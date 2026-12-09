"""Run the portable notebook on this computer with Python 3.9+."""
from __future__ import annotations
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from threading import Lock, Timer
from urllib.parse import parse_qs, urlparse
from urllib.request import Request, urlopen
import argparse
import hashlib
import json
import os
import shutil
import tempfile
import webbrowser

ROOT = Path(__file__).resolve().parent
CONTENT = ROOT / "field" / "content.js"
REGISTRY = json.loads((ROOT / "vendor" / "bergamot" / "models.json").read_text("utf-8"))
CACHE = Path(tempfile.gettempdir()) / "qingye-language-models"
WRITE_LOCK = Lock()
FORMATS = {"topic","study","project","work","social","interest"}
LEGACY_IMAGES = {"terrain","river","cyanotype","fern-study"}
TRACKS = {"","ai","vision","embodied","neuro"}

def get_content():
    body = CONTENT.read_text("utf-8").split("window.FIELDNOTES_FILE =",1)[1]
    value = json.loads(body.strip().removesuffix(";"))
    return value, (CONTENT.stat().st_mtime_ns // 1000 if value is not None else 0)

def valid(content):
    if not isinstance(content,dict) or content.get("version") != 1 or type(content.get("sample")) is not bool:
        return False
    def fields(obj, limits):
        return isinstance(obj,dict) and all(isinstance(obj.get(k),str) and len(obj[k])<=limit for k,limit in limits.items())
    profile=content.get("profile")
    if not fields(profile,dict(brand=240,name=240,role=240,location=240,intro=6000,bio=6000,email=254)) or not profile["brand"].strip() or not profile["name"].strip():
        return False
    entries=content.get("entries")
    if not isinstance(entries,list) or len(entries)>100:return False
    ids=set()
    for x in entries:
        if not fields(x,dict(id=80,title=240,period=80,summary=6000,detail=6000,kind=15)):return False
        if not x["id"] or x["id"] in ids or not x["title"].strip() or x["kind"] not in FORMATS:return False
        if "image" in x and (not isinstance(x["image"],str) or x["image"] not in LEGACY_IMAGES):return False
        if "track" in x and (not isinstance(x["track"],str) or x["track"] not in TRACKS):return False
        ids.add(x["id"])
    return True

class Notebook(SimpleHTTPRequestHandler):
    def allowed_host(self):
        return self.headers.get("Host")==f"127.0.0.1:{self.server.server_port}"
    def send_json(self,value,status=200):
        text=json.dumps(value,ensure_ascii=False).encode("utf-8")
        self.send_response(status);self.send_header("Content-Type","application/json; charset=utf-8")
        self.send_header("Content-Length",str(len(text)));self.send_header("Cache-Control","no-store");self.end_headers()
        self.wfile.write(text)
    def list_directory(self,path):
        self.send_error(404)
    def do_GET(self):
        if not self.allowed_host():self.send_error(403);return
        url=urlparse(self.path)
        if url.path=="/api/notebook":
            with WRITE_LOCK: content,revision=get_content()
            self.send_json(dict(content=content,revision=revision,canEdit=True));return
        if url.path=="/api/language-model":
            self.model(url.query);return
        if url.path in ("/","/index.html"):
            page=(ROOT/"index.html").read_text("utf-8").replace("window.FIELDNOTES_PORTABLE=true;","window.FIELDNOTES_PORTABLE=false;window.FIELDNOTES_MODEL_SERVER=true;").encode("utf-8")
            self.send_response(200);self.send_header("Content-Type","text/html; charset=utf-8")
            self.send_header("Content-Length",str(len(page)));self.send_header("Cache-Control","no-store");self.end_headers()
            self.wfile.write(page);return
        super().do_GET()
    def do_PUT(self):
        if not self.allowed_host() or self.path!="/api/notebook" or self.headers.get("Origin")!=f"http://127.0.0.1:{self.server.server_port}":
            self.send_error(403);return
        if self.headers.get_content_type()!="application/json":self.send_error(415);return
        try:
            size=int(self.headers.get("Content-Length","0"))
            if not 0<size<=750000:self.send_error(413);return
            data=json.loads(self.rfile.read(size))
            if not isinstance(data,dict) or not valid(data.get("content")):self.send_error(422);return
            with WRITE_LOCK:
                _,revision=get_content()
                if data.get("revision")!=revision:self.send_json(dict(error="conflict"),409);return
                encoded=json.dumps(data["content"],ensure_ascii=True,separators=(",",":"))
                with tempfile.NamedTemporaryFile(mode="w",encoding="utf-8",dir=CONTENT.parent,delete=False) as temp:
                    temp.write("window.FIELDNOTES_FILE = "+encoded+";\n")
                try:os.replace(temp.name,CONTENT)
                finally:Path(temp.name).unlink(missing_ok=True)
                _,revision=get_content()
            self.send_json(dict(revision=revision))
        except (ValueError,TypeError,KeyError):self.send_error(400)
        except OSError:self.send_error(500)
    def model(self,query):
        args=parse_qs(query)
        try:
            entry=REGISTRY[args["pair"][0]][args["file"][0]]
            digest=entry["expectedSha256Hash"]
            if args["v"][0]!=digest:raise KeyError
        except (IndexError,KeyError):self.send_error(404);return
        CACHE.mkdir(parents=True,exist_ok=True)
        target=CACHE/digest
        try:
            if not target.is_file():
                req=Request(entry["name"],headers={"Accept":"application/octet-stream","Accept-Encoding":"identity"})
                with urlopen(req,timeout=100) as remote, tempfile.NamedTemporaryFile(dir=CACHE,delete=False) as temp:
                    tmp=Path(temp.name);h=hashlib.sha256()
                    try:
                        while block:=remote.read(262144):h.update(block);temp.write(block)
                    except BaseException:
                        temp.close();tmp.unlink(missing_ok=True);raise
                try:
                    if h.hexdigest()!=digest:raise OSError("Invalid model checksum")
                    os.replace(tmp,target)
                finally:tmp.unlink(missing_ok=True)
            stream=target.open("rb")
        except (OSError,ValueError):self.send_error(502);return
        with stream:
            self.send_response(200);self.send_header("Content-Type","application/octet-stream")
            self.send_header("Content-Length",str(target.stat().st_size));self.send_header("Cache-Control","public, max-age=31536000, immutable");self.end_headers()
            try:shutil.copyfileobj(stream,self.wfile)
            except (ConnectionResetError,ConnectionAbortedError,BrokenPipeError):pass

class NotebookServer(ThreadingHTTPServer):
    request_queue_size = 64

if __name__=="__main__":
    ap=argparse.ArgumentParser();ap.add_argument("--port",type=int,default=0);ap.add_argument("--no-browser",action="store_true");args=ap.parse_args()
    server=NotebookServer(("127.0.0.1",args.port),partial(Notebook,directory=str(ROOT)))
    url=f"http://127.0.0.1:{server.server_port}/"
    print("Fieldnotes: "+url,flush=True)
    if not args.no_browser:Timer(.3,lambda:webbrowser.open(url)).start()
    try:server.serve_forever()
    except KeyboardInterrupt:pass
    finally:server.server_close()
