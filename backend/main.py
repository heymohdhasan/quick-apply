from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routers import answers, resume

app = FastAPI(title="Quick Apply Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(resume.router)
app.include_router(answers.router)


@app.get("/health")
def health():
    return {"status": "ok"}
