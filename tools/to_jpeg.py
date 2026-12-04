"""Save a PNG screenshot as the highest-quality JPEG that stays under the gate's 256 KiB cap."""
import io
import sys

from PIL import Image

CAP = 256 * 1024 - 2048


def main(src: str, dst: str) -> None:
    image = Image.open(src).convert("RGB")
    for quality in range(92, 40, -3):
        buffer = io.BytesIO()
        image.save(buffer, "JPEG", quality=quality, optimize=True, progressive=True)
        if buffer.tell() <= CAP:
            with open(dst, "wb") as out:
                out.write(buffer.getvalue())
            print(f"{dst}: {image.size[0]}x{image.size[1]} q{quality} {buffer.tell()} bytes")
            return
    raise SystemExit(f"{src}: cannot fit under the cap")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
