"""Bake loopable axial rotations from the portfolio's painted planet disks."""
from pathlib import Path
import subprocess

import cv2
import imageio_ffmpeg
import numpy as np
from PIL import Image

ART = Path(__file__).resolve().parents[1] / "art"
SIZE = 224
FPS = 18
FRAMES = 720
# Disk measurements in a 256px reference square, followed by equator angle.
DISKS = {
    "ringed": (129, 121, 85, -29),
    "earth": (127, 120, 88, -17),
    "mars": (128, 120, 89, 13),
    "gas": (127, 122, 90, -15),
    "volcanic": (127, 125, 92, 8),
    "dunes": (127, 123, 95, -12),
    "binary": (115, 126, 76, 4),
}


def artwork(name):
    if name in ("ringed", "earth", "mars", "gas"):
        atlas = Image.open(ART / "planet-atlas.webp")
        idx = ("ringed", "earth", "mars", "gas").index(name)
        w, h = atlas.width // 2, atlas.height // 2
        x, y = idx % 2 * w, idx // 2 * h
        tile = atlas.crop((x, y, x + w, y + h))
    else:
        tile = Image.open(ART / f"planet-{name}.webp")
    return np.asarray(tile.convert("RGB").resize((SIZE, SIZE), Image.Resampling.LANCZOS))


def bake(name, disk):
    original = artwork(name)
    cx, cy, radius, tilt = disk
    y, x = (np.indices((SIZE, SIZE), dtype=np.float32) + .5) * (256 / SIZE)
    dx, dy = (x-cx)/radius, (y-cy)/radius
    c, s = np.cos(np.radians(tilt)), np.sin(np.radians(tilt))
    u, v = dx*c + dy*s, dy*c - dx*s
    lon = np.arctan2(u, np.sqrt(np.maximum(0, 1-u*u-v*v)))
    interior = np.clip((1-np.hypot(dx, dy))*radius/3, 0, 1)
    surface = original
    if name == "ringed":
        # The near arc passes in front of the disk. Keep its original pixels still.
        along = (x-129)*c + (y-118)*s
        across = (y-118)*c - (x-129)*s
        inner = 18 * np.sqrt(np.maximum(0, 1-(along/112)**2))
        outer = 37 * np.sqrt(np.maximum(0, 1-(along/145)**2))
        ring = np.clip(across-inner+1, 0, 1)*np.clip(outer-across+1, 0, 1)
        surface = cv2.inpaint(original, ((ring*interior > .02)*255).astype("uint8"), 4, cv2.INPAINT_TELEA)
        interior *= 1-ring
    # Separate broad lighting from surface detail so the terminator stays put.
    luminance = cv2.cvtColor(surface, cv2.COLOR_RGB2GRAY).astype("float32")
    light = np.maximum(16, cv2.GaussianBlur(luminance, (0, 0), SIZE*.065))
    pigment = surface.astype("float32") / light[..., None]
    # Complete the unseen longitudes with feathered patches from the well-lit
    # interior. Sampling the photographed limb for a whole hemisphere smears it.
    pano_h, pano_w = SIZE, SIZE*4
    row, col = np.indices((pano_h, pano_w), dtype=np.float32)
    sv = 2*row/(pano_h-1)-1
    phi = col*2*np.pi/pano_w
    panorama = np.zeros((pano_h, pano_w, 3), dtype=np.float32)
    total = np.zeros_like(row)
    for side in range(4):
        angle = phi - side*np.pi/2
        blend = np.maximum(0, np.cos(angle)-.38)**2
        sy = sv + (1-sv*sv)*(.12*np.sin(side*np.pi/2))
        sx = np.sqrt(np.maximum(0, 1-sy*sy))*np.sin(angle)*(.92 if side%2 else 1)
        if side == 2:
            sx = -sx
        mx = (cx + radius*(sx*c-sy*s))*(SIZE/256)-.5
        my = (cy + radius*(sx*s+sy*c))*(SIZE/256)-.5
        patch = cv2.remap(pigment, mx.astype("float32"), my.astype("float32"), cv2.INTER_LINEAR)
        panorama += patch*blend[..., None]
        total += blend
    panorama /= total[..., None]
    pano_x = lon*(pano_w/(2*np.pi))
    pano_y = ((np.clip(v, -1, 1)+1)*.5*(pano_h-1)).astype("float32")
    weight = interior[..., None]
    stationary = original*(1-weight)
    illumination = weight*light[..., None]
    target = ART / f"spin-{name}.mp4"
    command = [imageio_ffmpeg.get_ffmpeg_exe(), "-hide_banner", "-loglevel", "error", "-y",
               "-f", "rawvideo", "-pixel_format", "rgb24", "-video_size", f"{SIZE}x{SIZE}",
               "-framerate", str(FPS), "-i", "-", "-an", "-c:v", "libx264", "-threads", "2",
               "-preset", "fast", "-crf", "19", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(target)]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as encoder:
        for frame in range(FRAMES):
            # Orthographic projection. Surface features compress at either limb.
            mx = (pano_x - frame*pano_w/FRAMES).astype("float32")
            texel = cv2.remap(panorama, mx, pano_y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)
            encoder.stdin.write(np.clip(stationary + illumination*texel, 0, 255).astype("uint8").tobytes())
        encoder.stdin.close()
        if encoder.wait():
            raise RuntimeError(f"Encoding failed for {name}")


if __name__ == "__main__":
    for name, disk in DISKS.items():
        bake(name, disk)
