from __future__ import annotations

import json

from fastapi import APIRouter, Depends, File, Form, Response, UploadFile

from app.core import (MAX_FILE_BYTES, decrypt_file, describe_container, encrypt_file)
from app.core.errors import InvalidInputError
from app.core.pipeline import MAX_CONTAINER_BYTES, sanitize_filename

from .deps import download_headers, job_slot, read_upload

router = APIRouter(prefix="/api", tags=["files"])

OCTET = "application/octet-stream"


def _parse_sequence(raw: str) -> list[str]:
    """Accept a JSON array '["vigenere","hill"]' or a comma list 'vigenere,hill'."""
    raw = (raw or "").strip()
    if raw.startswith("["):
        try:
            seq = json.loads(raw)
        except json.JSONDecodeError:
            raise InvalidInputError("Cipher sequence is not valid JSON.") from None
        if not all(isinstance(x, str) for x in seq):
            raise InvalidInputError("Cipher sequence must be a list of cipher names.")
        return seq
    return [p.strip() for p in raw.split(",") if p.strip()]


@router.post("/encrypt")
def encrypt(file: UploadFile = File(...), password: str = Form(...), sequence: str = Form(...),
            _slot: None = Depends(job_slot)):
    data = read_upload(file, MAX_FILE_BYTES)
    seq = _parse_sequence(sequence)
    blob = encrypt_file(data, file.filename, password, seq, file.content_type)
    out_name = sanitize_filename(file.filename) + ".clyr"
    return Response(blob, media_type=OCTET,
                    headers=download_headers(out_name, {"X-CipherLayer-Sequence": ",".join(seq)}))


@router.post("/decrypt")
def decrypt(file: UploadFile = File(...), password: str = Form(...), _slot: None = Depends(job_slot)):
    blob = read_upload(file, MAX_CONTAINER_BYTES)
    result = decrypt_file(blob, password)
    # Always served as an opaque download (never rendered by the browser); the real type is in a header.
    return Response(result.data, media_type=OCTET,
                    headers=download_headers(result.filename, {
                        "X-CipherLayer-Mime": result.mime,
                        "X-CipherLayer-Sequence": ",".join(result.sequence),
                    }))


@router.post("/inspect")
def inspect(file: UploadFile = File(...)):
    """Read the public header of a .clyr file (which ciphers were used). No password needed."""
    return describe_container(read_upload(file, MAX_CONTAINER_BYTES))
