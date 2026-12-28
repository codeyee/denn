"""Argument types and report output shared by management commands."""
from __future__ import annotations

import json
import os
import tempfile
from argparse import ArgumentTypeError

from django.core.management.base import CommandError


def positive_int(raw):
    try:
        value = int(raw)
    except (TypeError, ValueError):
        raise ArgumentTypeError('must be a positive integer')
    if isinstance(raw, bool) or value <= 0:
        raise ArgumentTypeError('must be a positive integer')
    return value


def non_negative_int(raw):
    try:
        value = int(raw)
    except (TypeError, ValueError):
        raise ArgumentTypeError('must be a non-negative integer')
    if isinstance(raw, bool) or value < 0:
        raise ArgumentTypeError('must be a non-negative integer')
    return value


def validate_output_path(path: str, label: str) -> str:
    """Return the parent of `path`; `label` names the option in error messages."""
    if not isinstance(path, str) or not path:
        raise CommandError(f'invalid --{label} path: path must be a non-empty string')
    if '\x00' in path:
        raise CommandError(f'invalid --{label} path: NUL bytes are not allowed')

    try:
        absolute_path = os.path.abspath(path)
        directory = os.path.dirname(absolute_path)
    except (OSError, TypeError, ValueError) as error:
        raise CommandError(f'invalid --{label} path: {error}') from error

    if not os.path.isdir(directory):
        raise CommandError(
            f'{label} parent is missing or not a directory: {directory}')
    if not os.access(directory, os.W_OK):
        raise CommandError(f'{label} directory is not writable: {directory}')
    if os.path.isdir(absolute_path):
        raise CommandError(f'{label} path is a directory: {absolute_path}')
    return directory


def write_json_atomic(path: str, document: dict, *, prefix: str, **dump_options) -> None:
    directory = os.path.dirname(os.path.abspath(path))
    fd, tmp_path = tempfile.mkstemp(dir=directory, prefix=prefix, suffix='.tmp')
    try:
        with os.fdopen(fd, 'w', encoding='utf-8') as handle:
            json.dump(document, handle, **dump_options)
            handle.write('\n')
        os.replace(tmp_path, path)
    except Exception:
        try:
            os.unlink(tmp_path)
        except OSError:
            # Best effort: the original error matters more than a leftover temp file.
            pass
        raise
