# app/routes/__init__.py

from .auth_routes import router as auth_router
from .user_routes import router as user_router
from .lead_routes import router as lead_router
from .master_routes import router as master_router
from .dashboard_routes import router as dashboard_router
from .communication_routes import router as communication_router
from .task_routes import router as task_router
from .demo_routes import router as demo_router
from .proposal_routes import router as proposal_router
from .deal_routes import router as deal_router
from .customer_routes import router as customer_router
from .activity_routes import router as activity_router
from .file_upload_routes import router as file_upload_router
# REMOVE THIS LINE:
# from .log_communication_routes import router as log_communication_router