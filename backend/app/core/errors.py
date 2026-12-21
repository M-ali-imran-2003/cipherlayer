"""Exceptions raised by the crypto pipeline. The API layer maps them to HTTP status codes."""


class CipherLayerError(Exception):
    """Base class for all expected pipeline errors."""


class InvalidInputError(CipherLayerError):
    """The caller gave bad input (empty/short password, bad sequence, file too large...)."""


class InvalidFileFormatError(CipherLayerError):
    """The uploaded file is not a valid .clyr container (bad magic/version/truncated header)."""


class DecryptionError(CipherLayerError):
    """Wrong password, or the file was modified/corrupted. Deliberately does not say which."""
