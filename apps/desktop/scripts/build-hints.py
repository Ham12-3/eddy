"""Prepare the offline hint model and its native runtime."""

import hashlib
import os
import shutil
import sys
from pathlib import Path
from urllib.request import urlopen
from zipfile import ZipFile

import yaml

DESKTOP = Path(__file__).resolve().parents[1]
CACHE = DESKTOP / ".cache" / "hints"
DEST = DESKTOP / "resources" / "hints"
RUNTIME = "https://github.com/ggml-org/llama.cpp/releases/download/b12721/llama-b12721-bin-win-cpu-x64.zip"


def digest(path: Path) -> str:
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def asset(name: str, url: str, sha: str) -> Path:
    cached = CACHE / name
    if cached.exists() and digest(cached) == sha:
        return cached
    partial = cached.with_suffix(".part")
    with urlopen(url, timeout=120) as response, partial.open("wb") as stream:  # noqa: S310 (pinned HTTPS assets)
        shutil.copyfileobj(response, stream)
    if digest(partial) != sha:
        raise ValueError(f"Checksum mismatch for {name}")
    partial.replace(cached)
    return cached


def main() -> None:
    CACHE.mkdir(parents=True, exist_ok=True)
    DEST.mkdir(parents=True, exist_ok=True)
    config = DESKTOP.parents[1] / "config" / "models.yaml"
    model = yaml.safe_load(config.read_text(encoding="utf8"))["desktop_hint"]
    base = f"https://huggingface.co/{model['repository']}/resolve/{model['revision']}"
    files = {
        "model.gguf": (f"{base}/{model['model']}.gguf", model["sha256"]),
        "LICENSE-LiquidAI.txt": (
            f"{base}/LICENSE",
            "5188f2b355da20647257a3156db5834c794e5fb5e6d8dc4d4cdbb3180e75b85b",
        ),
        "LICENSE-llama.cpp.txt": (
            "https://raw.githubusercontent.com/ggml-org/llama.cpp/79c69f4b0/LICENSE",
            "94f29bbed6a22c35b992c5c6ebf0e7c92f13b836b90f36f461c9cf2f0f1d010d",
        ),
    }
    for name, (url, sha) in files.items():
        shutil.copyfile(asset(name, url, sha), DEST / name)
    if sys.platform == "darwin":
        runtime = shutil.which(os.environ.get("EDDY_LLAMA_COMPLETION", "llama-completion"))
        if not runtime:
            raise SystemExit("Install llama-completion or set EDDY_LLAMA_COMPLETION to its path.")
        target = DEST / "llama-completion"
        if target.is_symlink():
            target.unlink()
        target.symlink_to(Path(runtime).resolve())
        (DEST / "model-name.txt").write_text(model["model"], encoding="utf8")
        print(f"Prepared {model['model']} for local Mac development.")
        return
    archive = asset(
        "runtime.zip", RUNTIME, "bef517fbed4bc174c9668bc153554726fc3094635af475bf57f2956fc8003046"
    )
    required = {
        "ggml.dll",
        "ggml-base.dll",
        "ggml-cpu-x64.dll",
        "libomp.dll",
        "llama.dll",
        "mtmd.dll",
        "llama-common.dll",
        "llama-completion.exe",
        "llama-completion-impl.dll",
        "LICENSE-LLVM-OpenMP",
    }
    with ZipFile(archive) as z:
        selected = required | {
            n for n in z.namelist() if n.startswith("ggml-cpu-") and n.endswith(".dll")
        }
        for name in selected:
            with z.open(name) as src, (DEST / name).open("wb") as dst:
                shutil.copyfileobj(src, dst)
    (DEST / "model-name.txt").write_text(model["model"], encoding="utf8")
    print(f"Packaged {model['model']} and its Windows CPU runtime.")


if __name__ == "__main__":
    main()
