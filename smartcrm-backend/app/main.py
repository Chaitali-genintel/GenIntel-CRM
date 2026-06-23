# =========================================================
# LOAD ENVIRONMENT VARIABLES
# =========================================================

from dotenv import load_dotenv
load_dotenv()
from fastapi import FastAPI

from fastapi.middleware.cors import CORSMiddleware

from app.config import settings

from app.database import Base
from app.database import engine

# =========================================================
# IMPORT MODELS
# =========================================================

from app.models.user_model import User

from app.models.master_model import LeadSource
from app.models.master_model import Product

from app.models.lead_model import Lead

from app.models.communication_model import LeadCommunication

from app.models.task_model import LeadTask

from app.models.demo_model import DemoSchedule

from app.models.proposal_model import Proposal

from app.models.deal_model import Deal

from app.models.customer_model import Customer

from app.models.activity_log_model import ActivityLog

from app.models.attachment_model import Attachment

from app.models.log_communication_model import LogCommunication

# =========================================================
# IMPORT ROUTES
# =========================================================

from app.routes.auth_routes import router as auth_router

from app.routes.user_routes import router as user_router

from app.routes.lead_routes import router as lead_router

from app.routes.master_routes import router as master_router

from app.routes.dashboard_routes import router as dashboard_router

from app.routes.communication_routes import router as communication_router

from app.routes.task_routes import router as task_router

from app.routes.demo_routes import router as demo_router

from app.routes.proposal_routes import router as proposal_router

from app.routes.deal_routes import router as deal_router

from app.routes.customer_routes import router as customer_router

from app.routes.activity_routes import router as activity_router

from app.routes.file_upload_routes import router as file_upload_router

from app.routes.log_communication_routes import router as log_communication_router

# =========================================================
# CREATE DATABASE TABLES
# =========================================================

Base.metadata.create_all(bind=engine)

# =========================================================
# FASTAPI APPLICATION
# =========================================================

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION
)

# =========================================================
# CORS CONFIGURATION
# =========================================================

app.add_middleware(
    CORSMiddleware,

    allow_origins=[
        settings.FRONTEND_URL,
        "http://localhost:3000",
        "http://localhost:5173"
    ],

    allow_credentials=True,

    allow_methods=["*"],

    allow_headers=["*"],
)

# =========================================================
# INCLUDE ROUTERS
# =========================================================

app.include_router(auth_router)

app.include_router(user_router)

app.include_router(lead_router)

app.include_router(master_router)

app.include_router(dashboard_router)

app.include_router(communication_router)

app.include_router(task_router)

app.include_router(demo_router)

app.include_router(proposal_router)

app.include_router(deal_router)

app.include_router(customer_router)

app.include_router(activity_router)

app.include_router(file_upload_router)

app.include_router(log_communication_router)

# =========================================================
# ROOT API
# =========================================================

@app.get("/")
def root():

    return {

        "status": "success",

        "message": "SmartCRM Backend Running Successfully",

        "app_name": settings.APP_NAME,

        "version": settings.APP_VERSION
    }

# =========================================================
# HEALTH CHECK
# =========================================================

@app.get("/health")
def health_check():

    return {

        "status": "success",

        "message": "Server is healthy"
    }