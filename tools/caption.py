"""Render the captions recorded by encore.js with imageio-ffmpeg."""
import json
import subprocess
from pathlib import Path

import imageio_ffmpeg

captions = json.loads(Path("scratch/encore.json").read_text(encoding="utf-8"))
first = captions[0]["at"]
length = captions[-1]["at"] - first


def clock(t):
    ms = round((t - first) * 1000)
    return f"00:{ms//60000:02}:{ms//1000%60:02},{ms%1000:03}"


def run(*args):
    subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-y", *args], check=True)


srt = "\n\n".join(
    f"{i+1}\n{clock(a['at'])} --> {clock(b['at'])}\n{a['text']}"
    for i, (a, b) in enumerate(zip(captions, captions[1:]))
)
Path("docs/encore.en.srt").write_text(srt + "\n", encoding="utf-8")
video = "docs/Encore.mp4"
style = "FontName=Arial,FontSize=11,Bold=1,PrimaryColour=&H00FFFFFF,Outline=0,Shadow=0,MarginV=7,Alignment=2"
run(
    "-ss", str(first), "-i", "scratch/encore.webm", "-t", str(length),
    "-vf", f"pad=1344:1024:0:0:color=0x211936,subtitles=docs/encore.en.srt:force_style='{style}'",
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "16",
    "-preset", "veryfast", "-threads", "5", "-movflags", "+faststart", "-an", video,
)
run("-i", video, "-vf", f"fps={12/length},scale=448:-2,tile=3x4", "-frames:v", "1", "scratch/sequence.jpg")
