import threading
import time
import uuid
from collections import deque
from dataclasses import dataclass, field
from typing import Any, Optional


@dataclass
class Job:
    id: str
    params: dict
    status: str = "queued"  # queued | running | done | error | cancelled
    log: deque = field(default_factory=lambda: deque(maxlen=2000))
    output_path: Optional[str] = None
    error: Optional[str] = None
    created_at: float = field(default_factory=time.time)
    started_at: Optional[float] = None
    finished_at: Optional[float] = None
    process: Any = None

    def to_public(self) -> dict:
        return {
            "id": self.id,
            "status": self.status,
            "params": self.params,
            "output_path": self.output_path,
            "error": self.error,
            "created_at": self.created_at,
            "started_at": self.started_at,
            "finished_at": self.finished_at,
            "log_tail": list(self.log)[-30:],
        }


class JobManager:
    def __init__(self):
        self._jobs: dict[str, Job] = {}
        self._lock = threading.Lock()

    def create(self, params: dict) -> Job:
        job = Job(id=uuid.uuid4().hex[:12], params=params)
        with self._lock:
            self._jobs[job.id] = job
        return job

    def get(self, job_id: str) -> Optional[Job]:
        return self._jobs.get(job_id)

    def list(self) -> list[Job]:
        with self._lock:
            return sorted(self._jobs.values(), key=lambda j: j.created_at, reverse=True)

    def cancel(self, job_id: str) -> bool:
        job = self.get(job_id)
        if not job or job.status not in {"queued", "running"}:
            return False
        if job.process is not None:
            try:
                job.process.terminate()
            except Exception:
                pass
        job.status = "cancelled"
        job.finished_at = time.time()
        return True


manager = JobManager()
