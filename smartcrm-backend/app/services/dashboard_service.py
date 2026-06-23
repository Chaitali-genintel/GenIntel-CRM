"""
dashboard_service.py
────────────────────
All dashboard aggregation logic lives here.
The router stays thin; every query is in this service so it can be
unit-tested independently and reused by other routers if needed.
"""

from datetime import datetime, timedelta
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.lead_model import Lead
from app.models.deal_model import Deal
from app.models.demo_model import DemoSchedule
from app.models.proposal_model import Proposal
from app.models.customer_model import Customer
from app.models.task_model import LeadTask


# ──────────────────────────────────────────────────────────────────────────────
# Internal helpers
# ──────────────────────────────────────────────────────────────────────────────

def _count(db: Session, model, *filters) -> int:
    """Return an int count (never None) for any filtered query."""
    return db.query(func.count()).select_from(model).filter(*filters).scalar() or 0


def _sum(db: Session, model, column, *filters) -> float:
    """Return a float sum (never None) for any filtered query."""
    result = db.query(func.sum(column)).select_from(model).filter(*filters).scalar()
    return float(result) if result else 0.0


# ──────────────────────────────────────────────────────────────────────────────
# Lead summary
# ──────────────────────────────────────────────────────────────────────────────

def get_lead_summary(db: Session) -> dict:
    """
    Returns counts for every lead_status and lead_priority defined
    in the leads table ENUM so the frontend never gets a missing key.
    """
    # Status counts — mirrors all values in leads.lead_status ENUM
    status_counts = {
        "total_leads":          _count(db, Lead),
        "new_leads":            _count(db, Lead, Lead.lead_status == "NEW"),
        "contacted_leads":      _count(db, Lead, Lead.lead_status == "CONTACTED"),
        "qualified_leads":      _count(db, Lead, Lead.lead_status == "QUALIFIED"),
        "demo_scheduled_leads": _count(db, Lead, Lead.lead_status == "DEMO_SCHEDULED"),
        "demo_done_leads":      _count(db, Lead, Lead.lead_status == "DEMO_DONE"),
        "proposal_sent_leads":  _count(db, Lead, Lead.lead_status == "PROPOSAL_SENT"),
        "negotiation_leads":    _count(db, Lead, Lead.lead_status == "NEGOTIATION"),
        "won_leads":            _count(db, Lead, Lead.lead_status == "WON"),
        "lost_leads":           _count(db, Lead, Lead.lead_status == "LOST"),
        "not_interested_leads": _count(db, Lead, Lead.lead_status == "NOT_INTERESTED"),
        "future_followup_leads":_count(db, Lead, Lead.lead_status == "FUTURE_FOLLOW_UP"),
    }

    # Priority counts — mirrors all values in leads.lead_priority ENUM
    priority_counts = {
        "hot_leads":    _count(db, Lead, Lead.lead_priority == "HOT"),
        "high_leads":   _count(db, Lead, Lead.lead_priority == "HIGH"),
        "medium_leads": _count(db, Lead, Lead.lead_priority == "MEDIUM"),
        "low_leads":    _count(db, Lead, Lead.lead_priority == "LOW"),
        # Alias kept for backward-compat with old dashboard key names
        "warm_leads":   _count(db, Lead, Lead.lead_priority == "HIGH"),
        "cold_leads":   _count(db, Lead, Lead.lead_priority == "LOW"),
    }

    # Estimated pipeline value from leads (not yet deals)
    estimated_value = _sum(
        db, Lead, Lead.estimated_deal_value,
        Lead.lead_status.notin_(["LOST", "NOT_INTERESTED"])
    )

    return {
        **status_counts,
        **priority_counts,
        "estimated_pipeline_value": round(estimated_value, 2),
    }


# ──────────────────────────────────────────────────────────────────────────────
# Customer summary
# ──────────────────────────────────────────────────────────────────────────────

def get_customer_summary(db: Session) -> dict:
    return {
        "total_customers":     _count(db, Customer),
        "active_customers":    _count(db, Customer, Customer.subscription_status == "ACTIVE"),
        "trial_customers":     _count(db, Customer, Customer.subscription_status == "TRIAL"),
        "expired_customers":   _count(db, Customer, Customer.subscription_status == "EXPIRED"),
        "suspended_customers": _count(db, Customer, Customer.subscription_status == "SUSPENDED"),
        "cancelled_customers": _count(db, Customer, Customer.subscription_status == "CANCELLED"),
        # Onboarding breakdown
        "onboarding_not_started": _count(db, Customer, Customer.onboarding_status == "NOT_STARTED"),
        "onboarding_in_progress": _count(db, Customer, Customer.onboarding_status == "IN_PROGRESS"),
        "onboarding_completed":   _count(db, Customer, Customer.onboarding_status == "COMPLETED"),
        "onboarding_on_hold":     _count(db, Customer, Customer.onboarding_status == "ON_HOLD"),
        # Plan breakdown
        "plan_free_trial":  _count(db, Customer, Customer.subscription_plan == "FREE_TRIAL"),
        "plan_standard":    _count(db, Customer, Customer.subscription_plan == "STANDARD"),
        "plan_pro":         _count(db, Customer, Customer.subscription_plan == "PRO"),
        "plan_enterprise":  _count(db, Customer, Customer.subscription_plan == "ENTERPRISE"),
        "plan_custom":      _count(db, Customer, Customer.subscription_plan == "CUSTOM"),
    }


# ──────────────────────────────────────────────────────────────────────────────
# Deal summary
# ──────────────────────────────────────────────────────────────────────────────

def get_deal_summary(db: Session) -> dict:
    open_pipeline  = _sum(db, Deal, Deal.deal_value, Deal.deal_status == "OPEN")
    won_value      = _sum(db, Deal, Deal.deal_value, Deal.deal_status == "WON")
    total_value    = _sum(db, Deal, Deal.deal_value)

    open_deals  = _count(db, Deal, Deal.deal_status == "OPEN")
    won_deals   = _count(db, Deal, Deal.deal_status == "WON")
    lost_deals  = _count(db, Deal, Deal.deal_status == "LOST")
    total_deals = _count(db, Deal)

    # Stage breakdown
    stage_counts = {}
    for stage in ["QUALIFICATION", "DEMO", "PROPOSAL", "NEGOTIATION", "CLOSED_WON", "CLOSED_LOST"]:
        stage_counts[f"stage_{stage.lower()}"] = _count(db, Deal, Deal.stage == stage)

    # Win rate (avoid div/0)
    closed = won_deals + lost_deals
    win_rate = round((won_deals / closed) * 100, 1) if closed > 0 else 0.0

    return {
        "total_deals":      total_deals,
        "open_deals":       open_deals,
        "won_deals":        won_deals,
        "lost_deals":       lost_deals,
        "pipeline_value":   round(open_pipeline, 2),
        "won_deal_value":   round(won_value, 2),
        "total_deal_value": round(total_value, 2),
        "win_rate_percent": win_rate,
        **stage_counts,
    }


# ──────────────────────────────────────────────────────────────────────────────
# Demo summary
# ──────────────────────────────────────────────────────────────────────────────

def get_demo_summary(db: Session) -> dict:
    today     = datetime.utcnow().date()
    tomorrow  = today + timedelta(days=1)
    week_end  = today + timedelta(days=7)

    return {
        "total_demos":      _count(db, DemoSchedule),
        "scheduled_demos":  _count(db, DemoSchedule, DemoSchedule.demo_status == "SCHEDULED"),
        "completed_demos":  _count(db, DemoSchedule, DemoSchedule.demo_status == "COMPLETED"),
        "rescheduled_demos":_count(db, DemoSchedule, DemoSchedule.demo_status == "RESCHEDULED"),
        "cancelled_demos":  _count(db, DemoSchedule, DemoSchedule.demo_status == "CANCELLED"),
        "no_show_demos":    _count(db, DemoSchedule, DemoSchedule.demo_status == "NO_SHOW"),
        # Upcoming demos
        "demos_today":      _count(db, DemoSchedule,
                                   DemoSchedule.demo_date >= today,
                                   DemoSchedule.demo_date < tomorrow,
                                   DemoSchedule.demo_status == "SCHEDULED"),
        "demos_this_week":  _count(db, DemoSchedule,
                                   DemoSchedule.demo_date >= today,
                                   DemoSchedule.demo_date <= week_end,
                                   DemoSchedule.demo_status == "SCHEDULED"),
        # Mode breakdown
        "online_demos":     _count(db, DemoSchedule, DemoSchedule.demo_mode == "ONLINE"),
        "offline_demos":    _count(db, DemoSchedule, DemoSchedule.demo_mode == "OFFLINE"),
        "phone_demos":      _count(db, DemoSchedule, DemoSchedule.demo_mode == "PHONE"),
    }


# ──────────────────────────────────────────────────────────────────────────────
# Proposal summary
# ──────────────────────────────────────────────────────────────────────────────

def get_proposal_summary(db: Session) -> dict:
    total_value    = _sum(db, Proposal, Proposal.final_amount)
    accepted_value = _sum(db, Proposal, Proposal.final_amount,
                          Proposal.proposal_status == "ACCEPTED")

    total_proposals   = _count(db, Proposal)
    accepted          = _count(db, Proposal, Proposal.proposal_status == "ACCEPTED")
    rejected          = _count(db, Proposal, Proposal.proposal_status == "REJECTED")
    sent              = _count(db, Proposal, Proposal.proposal_status == "SENT")

    acceptance_rate = round((accepted / total_proposals) * 100, 1) if total_proposals > 0 else 0.0

    return {
        "total_proposals":      total_proposals,
        "draft_proposals":      _count(db, Proposal, Proposal.proposal_status == "DRAFT"),
        "proposals_sent":       sent,
        "proposals_viewed":     _count(db, Proposal, Proposal.proposal_status == "VIEWED"),
        "accepted_proposals":   accepted,
        "rejected_proposals":   rejected,
        "revised_proposals":    _count(db, Proposal, Proposal.proposal_status == "REVISED"),
        "expired_proposals":    _count(db, Proposal, Proposal.proposal_status == "EXPIRED"),
        "total_proposal_value": round(total_value, 2),
        "accepted_value":       round(accepted_value, 2),
        "acceptance_rate":      acceptance_rate,
    }


# ──────────────────────────────────────────────────────────────────────────────
# Task summary
# ──────────────────────────────────────────────────────────────────────────────

def get_task_summary(db: Session) -> dict:
    today    = datetime.utcnow()
    tomorrow = today + timedelta(days=1)

    return {
        "total_tasks":      _count(db, LeadTask),
        "pending_tasks":    _count(db, LeadTask, LeadTask.status == "PENDING"),
        "in_progress_tasks":_count(db, LeadTask, LeadTask.status == "IN_PROGRESS"),
        "completed_tasks":  _count(db, LeadTask, LeadTask.status == "COMPLETED"),
        "cancelled_tasks":  _count(db, LeadTask, LeadTask.status == "CANCELLED"),
        "overdue_tasks":    _count(db, LeadTask, LeadTask.status == "OVERDUE"),
        # Due today (pending only)
        "due_today":        _count(db, LeadTask,
                                   LeadTask.due_date >= today,
                                   LeadTask.due_date < tomorrow,
                                   LeadTask.status.in_(["PENDING", "IN_PROGRESS"])),
        # Priority breakdown (open tasks only)
        "urgent_tasks": _count(db, LeadTask,
                               LeadTask.priority == "URGENT",
                               LeadTask.status.in_(["PENDING", "IN_PROGRESS"])),
        "high_tasks":   _count(db, LeadTask,
                               LeadTask.priority == "HIGH",
                               LeadTask.status.in_(["PENDING", "IN_PROGRESS"])),
    }


# ──────────────────────────────────────────────────────────────────────────────
# Follow-up summary
# ──────────────────────────────────────────────────────────────────────────────

def get_followup_summary(db: Session) -> dict:
    today    = datetime.utcnow().date()
    tomorrow = today + timedelta(days=1)
    week_end = today + timedelta(days=7)

    return {
        "today_followups":      _count(db, Lead,
                                       Lead.next_followup_date >= today,
                                       Lead.next_followup_date < tomorrow),
        "this_week_followups":  _count(db, Lead,
                                       Lead.next_followup_date >= today,
                                       Lead.next_followup_date <= week_end),
        "overdue_followups":    _count(db, Lead,
                                       Lead.next_followup_date < today,
                                       Lead.lead_status.notin_(["WON", "LOST", "NOT_INTERESTED"])),
    }


# ──────────────────────────────────────────────────────────────────────────────
# Main entry point — called by the router
# ──────────────────────────────────────────────────────────────────────────────

def get_dashboard_summary(db: Session) -> dict:
    """
    Aggregate all KPIs into a single response dict.
    Each sub-section is computed by its own focused function so that
    failures are isolated and easy to debug.
    """
    return {
        "lead_summary":     get_lead_summary(db),
        "customer_summary": get_customer_summary(db),
        "deal_summary":     get_deal_summary(db),
        "demo_summary":     get_demo_summary(db),
        "proposal_summary": get_proposal_summary(db),
        "task_summary":     get_task_summary(db),
        "followup_summary": get_followup_summary(db),
    }