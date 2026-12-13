"""Entrypoint for staging-only GitHub Actions, excluding account pollers."""
from datetime import datetime
from urllib.error import HTTPError
import sys
from common import Staging, UTC
from poll import poll
from sync import sync
from triage import triage
from watchdog import watchdog

JOBS = {"poll": poll, "sync": sync, "triage": triage, "watchdog": watchdog}

if __name__ == "__main__":
    try:
        job = sys.argv[1]
        JOBS[job](Staging(job), datetime.now(UTC))
    except HTTPError as exc:
        sys.exit(f"Staging job aborted on HTTP {exc.code}")
    except Exception as exc:
        # Never log credentials, request URLs or untrusted provider content.
        sys.exit(f"Staging job aborted ({type(exc).__name__}). Check policy, credentials and evidence.")
