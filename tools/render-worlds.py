"""Render original, rotating spheres and their still previews. No source images required.
python tools/render-worlds.py [--stills] [gas ...]    (NumPy, OpenCV, imageio-ffmpeg)
"""
import subprocess
import sys
from pathlib import Path

import cv2
import imageio_ffmpeg
import numpy as np

ART = Path(__file__).resolve().parents[1] / "art"
W, H = 1536, 768
# Light color at the limb, inclination of the equator in screen space, seed.
WORLDS = {
    "gas":      ((168, 131, 255), -18, 213),
    "frost":    ((78, 195, 255), 19, 51),
    "volcanic": ((255, 88, 31), 10, 27),
    "ringed":   ((255, 195, 113), -23, 7),
    "earth":    ((61, 223, 211), 16, 32),
    "mars":     ((245, 114, 178), -30, 113),
    "aurora":   ((112, 249, 251), -32, 87),
    "binary":   ((185, 216, 255), 12, 37)
}
clip = lambda a: np.clip(a, 0, 1)
rgb = lambda x: np.asarray(x, dtype=np.float32)
column = lambda x: x[..., None]


def texture(kind, seed):
    rng = np.random.default_rng(seed)
    y, x = np.indices((H, W), dtype="f")
    y = 2*y/H-1
    x = x/W

    def noise(scale, stretch=1, warp=0, octaves=7, persistence=.56):
        field = np.zeros_like(x)
        for k in range(octaves):
            rows = min(H, int(scale*2**k))
            cols = max(2, min(W, int(2*rows/stretch)))
            samples = rng.standard_normal((rows, cols), dtype="f")
            field += persistence**k * cv2.remap(samples, x*cols, ((1+y+warp)*.5*rows).astype("f"),
                                                cv2.INTER_CUBIC, borderMode=cv2.BORDER_WRAP)
        return field

    def gradient(level, *colors):
        f = clip(level)*(len(colors)-1)
        return np.stack([np.interp(f, np.arange(len(colors)), c)
                         for c in zip(*colors)], axis=-1).astype("f")

    a = noise(5)
    b = noise(13, warp=.08*a)
    terrain = noise(7, warp=.07*b, persistence=.68)
    fire = np.zeros_like(x)
    if kind in ("gas", "ringed"):
        # Zonal jets curl around several rotating storms.
        bend = .026*a+.009*b+.008*terrain
        for u,v,r in [(.48,.18,.135),(.82,-.36,.09),(.24,-.41,.06),(.06,.51,.17)]:
            dx, dy = (x-u+.5)%1-.5, y-v
            d = np.hypot(6*dx,dy*1.8)/r
            angle = 4.7*np.exp(-d*d*.5)
            bend += dy*(np.cos(angle)-1)+3*dx*np.sin(angle)+.09*np.exp(-d*d*2)
        bands = noise(64, 120, bend, 5)
        haze = noise(21, 10, bend)
        z = .51+.13*bands+.11*np.sin((y+bend)*23)+.12*haze+.09*b+.035*terrain
        if kind == "gas":
            result = gradient(z,(21,16,63),(64,39,134),(149,107,218),(224,185,253),(240,248,255))
        else:
            result = gradient(z,(92,54,56),(169,103,62),(218,170,108),(255,219,165),(255,249,212))
    elif kind == "aurora":
        # Narrow golden currents and polar lights over a blue ocean.
        wave = 2*y+.17*a+.045*terrain+.08*b
        t = .5+.16*terrain+.1*a+.18*np.cos(7*wave)
        result = gradient(t,(11,22,90),(24,67,173),(49,170,229),(66,238,227),(255,247,192))
        ribbons = clip(1.22-abs(np.sin(6*wave)+.14*b)*5)*clip(.6+.55*a)
        result += column(ribbons)*(rgb([255,213,122])-result)
    elif kind == "earth":
        sea = gradient(.55+.3*a+.08*terrain,(5,30,72),(7,86,126),(10,206,187))
        islands = gradient(.55+.22*terrain,(5,68,69),(24,170,129),(214,232,167))
        result = sea + column(clip((a+.35*b-.12)*14))*(islands-sea)
        cloud = clip(noise(8,1.7,.14*b)*.42+.08*terrain-.07)
        result += column(np.maximum(cloud,clip((abs(y)-.78)*7+.16*b)))*(rgb([223,255,255])-result)
    else:
        if kind == "frost":
            z = .45+.13*terrain+.15*a+.13*b
            z -= .44*np.exp(-9*abs(terrain+.6*b))
            result = gradient(z,(12,48,115),(41,149,208),(162,233,255),(253,255,255))
        elif kind == "volcanic":
            fissure = abs(terrain+.36*a)
            fire = (np.exp(-fissure*5)+.18*np.exp(-fissure)) * clip(.58+.31*b+.12*a)
            result = gradient(.44+.2*a+.16*b,(19,11,20),(83,42,42),(214,127,87))
        else:
            z = .48+.21*a+.12*b+.09*terrain
            result = (gradient(z,(63,12,50),(182,54,99),(251,139,149),(255,211,175))
                      if kind == "mars" else gradient(z,(19,32,61),(102,128,166),(232,234,242)))
            for _ in range(1150):
                r = int(2+48*rng.random()**7)
                i,j = rng.integers(0,H),rng.integers(0,W)
                region = np.s_[max(0,i-r*2):i+r*2,max(0,j-r*2):j+r*2]
                d = np.hypot((x[region]*W-j)*max(.55,np.sin(i*np.pi/H)), (y[region]+1)*H/2-i)/r
                terrain[region] += r**.65*(.31*np.exp(-((d-1)*7)**2)-.52*clip(1-d**3))
        dy, dx = np.gradient(terrain)
        result *= column(np.clip(1+.49*(dx+dy),.32,1.65))
    return np.dstack([np.clip(result,0,255),255*clip(fire)]).astype("uint8")


def projection(kind, size, rim, angle, seed):
    # Orthographic projection with a tilted pole and stationary illumination.
    y,x = (np.indices((size,size), dtype="f")+.5-size/2)/(size*(.25 if kind=="ringed" else .432))
    r = np.hypot(x,y)
    z = np.sqrt(clip(1-r*r))
    c,s = np.cos(np.radians(angle)), np.sin(np.radians(angle))
    u,v = (x*c+y*s).astype("f"),(y*c-x*s).astype("f")
    tilt = .235 if kind == "ringed" else .105
    ct = np.sqrt(1-tilt**2)
    lon = (np.arctan2(u, z*ct+v*tilt)/(2*np.pi)+.5)*W
    lat = (.5+np.arcsin(np.clip(v*ct-z*tilt,-1,1))/np.pi)*(H-1)
    # A broad frontal source and skylight on every normal. No terminator.
    disk = clip((1-r)*size*(.25 if kind=="ringed" else .432)+.5)
    facing = .94*z-.24*x-.19*y
    shade = .78 + .33*clip(facing)
    rim_light = rgb(rim)
    scattering = .53*np.exp(-38*abs(1-r)) + .20*np.exp(-10*abs(1-r))
    glow = column(scattering+.046)*rim_light + rgb([3,4,8])
    glow += column(.115*clip(facing)**9)*rgb([200,220,255])
    # Keep the soft atmosphere and the ring gaps transparent in the still.
    halo = (.59*np.exp(-32*abs(1-r)) + .17*np.exp(-16*abs(1-r))) * clip((1.15-r)*30)
    alpha = disk+(1-disk)*halo
    surround = np.broadcast_to(rim_light, glow.shape)
    if kind == "ringed":
        d = np.hypot(u,v/tilt)
        grains = np.random.default_rng(seed).uniform(.78,1,1024)
        dust = grains[(d*810).astype(int)%1024].astype("f")
        belts = (.30*clip((d-1.17)*23)*clip((1.39-d)*31)+.97*clip((d-1.4)*50)*clip((1.72-d)*80)
                 +.81*clip((d-1.75)*90)*clip((2-d)*50)+.79*clip(1-abs(d-2.045)*76))
        pigment = column(.93+.07*np.sin(150*d))*rgb([255,228,174])
        opacity = belts*dust
        near = opacity*(v>0)
        glow = glow*column(1-near)+pigment*column(near)
        shade *= 1-near
        # The same ring texture extends outside the disk on both sides.
        outside = opacity+(1-opacity)*halo
        surround = (pigment*column(opacity)+rim_light*column((1-opacity)*halo))/column(np.maximum(outside,1e-6))
        alpha = disk+(1-disk)*outside
    return lon.astype("f"),lat.astype("f"),column(shade),glow,disk,surround,alpha


def render(kind, stills):
    rim, angle, seed = WORLDS[kind]
    tex = texture(kind, seed)

    def renderer(size, *, transparent=False):
        lon, lat, shade, glow, disk, surround, alpha = projection(kind, size, rim, angle, seed)

        def draw(turn):
            sample = cv2.remap(tex,lon-W*turn,lat,cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
            color = sample[:,:,:3]*shade+glow
            if kind=="volcanic":
                heat = sample[:,:,3:4]/255.
                color += (heat*rgb([570,123,12])+heat**3*rgb([90,253,130]))
            if transparent:
                # Straight alpha prevents dark fringes on bright backgrounds.
                weight = column(disk/np.maximum(alpha,1e-6))
                color = np.dstack([color*weight+surround*(1-weight),255*alpha])
            # The video covers the rotating disk only. Keep bright padding
            # beyond its outline so chroma subsampling cannot introduce black.
            return np.clip(color,0,255).astype("uint8")
        return draw

    still = renderer(640, transparent=True)(0)
    ok, data = cv2.imencode(".webp", still[:,:,[2,1,0,3]], [cv2.IMWRITE_WEBP_QUALITY,95])
    if not ok:
        raise RuntimeError(kind)
    (ART / f"world-{kind}.webp").write_bytes(data.tobytes())
    if stills:
        return
    size, frames = 320, 384
    draw = renderer(size)
    command = [imageio_ffmpeg.get_ffmpeg_exe(),"-loglevel","error","-y","-f","rawvideo",
               "-pixel_format","rgb24","-video_size",f"{size}x{size}","-framerate","14","-i","-",
               "-an","-c:v","libx264","-threads","3","-preset","fast","-crf","22","-pix_fmt","yuv420p",
               "-movflags","+faststart",str(ART/f"world-{kind}.mp4")]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as encoder:
        for frame in range(frames):
            encoder.stdin.write(draw(frame/frames).tobytes())
        encoder.stdin.close()
        if encoder.wait():
            raise RuntimeError(kind)


if __name__ == "__main__":
    for name in [arg for arg in sys.argv[1:] if not arg.startswith("--")] or WORLDS:
        print(name, flush=True)
        render(name,"--stills" in sys.argv)
