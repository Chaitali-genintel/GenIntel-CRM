# generate_lead_template.py
import os
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation

# Create workbook
wb = Workbook()

# ── Sheet 1: Leads Import Template ─────────────────────────────────────────
ws = wb.active
ws.title = "Leads Import"
ws.freeze_panes = "A2"

# Column definitions (header, width, example, note)
columns = [
    ("company_name",        28, "Kavya Enterprises",        "REQUIRED – Company or business name"),
    ("contact_person",      22, "Kavya Deshmukh",           "REQUIRED – Primary contact full name"),
    ("designation",         20, "Director",                 "Job title / designation"),
    ("mobile",              18, "9876543210",               "Primary mobile (10 digits)"),
    ("alternate_mobile",    18, "9123456789",               "Alternate / secondary mobile"),
    ("email",               28, "kavya@kavyaent.com",       "Business email address"),
    ("website",             28, "https://www.kavyaent.com", "Company website URL"),
    ("customer_type",       20, "EPC",                      "EPC | SOLAR_DEVELOPER | O_AND_M | UTILITY | DISTRIBUTOR | OTHER"),
    ("city",                18, "Pune",                     "City name"),
    ("state",               18, "Maharashtra",              "State name"),
    ("pincode",             14, "411001",                   "6-digit postal code"),
    ("address",             36, "Office 401, TechPark, Hinjewadi", "Full street address"),
    ("lead_priority",       16, "WARM",                     "HOT | WARM | COLD"),
    ("lead_status",         20, "NEW",                      "NEW | CONTACTED | QUALIFIED | DEMO_SCHEDULED | DEMO_DONE | PROPOSAL_SENT | NEGOTIATION | WON | LOST | NOT_INTERESTED | FUTURE_FOLLOW_UP"),
    ("estimated_deal_value",20, "250000",                   "Numeric value in INR (no commas/symbols)"),
    ("expected_closure_date",20,"2026-06-30",               "Date: YYYY-MM-DD"),
    ("pain_points",         30, "High acquisition cost",    "Key customer pain points"),
    ("requirement_notes",   36, "Need 500kW rooftop solution", "Detailed requirements"),
    ("notes",               36, "Met at Solar Expo 2026",   "General notes / remarks"),
]

# Styles
HEADER_BG    = "1A56DB"
REQ_BG       = "DBEAFE"
OPT_BG       = "F0FDF4"
HEADER_FONT  = Font(name="Arial", bold=True, color="FFFFFF", size=10)
REQ_FONT     = Font(name="Arial", size=9, color="1E40AF")
OPT_FONT     = Font(name="Arial", size=9, color="166534")
DATA_FONT    = Font(name="Arial", size=9)
NOTE_FONT    = Font(name="Arial", size=8, color="6B7280", italic=True)
thin         = Side(style="thin", color="CBD5E1")
border       = Border(left=thin, right=thin, top=thin, bottom=thin)
center       = Alignment(horizontal="center", vertical="center", wrap_text=True)
left_wrap    = Alignment(horizontal="left",   vertical="center", wrap_text=True)

REQUIRED_COLS = {"company_name", "contact_person"}

# Row 1: Headers
for col_idx, (col_name, width, _, _note) in enumerate(columns, 1):
    cell = ws.cell(row=1, column=col_idx, value=col_name)
    cell.font = HEADER_FONT
    cell.fill = PatternFill("solid", fgColor=HEADER_BG)
    cell.alignment = center
    cell.border = border
    ws.column_dimensions[chr(64 + col_idx)].width = width
ws.row_dimensions[1].height = 32

# Row 2: Notes
for col_idx, (col_name, _, _, note) in enumerate(columns, 1):
    cell = ws.cell(row=2, column=col_idx, value=note)
    is_req = col_name in REQUIRED_COLS
    cell.font = REQ_FONT if is_req else NOTE_FONT
    cell.fill = PatternFill("solid", fgColor=REQ_BG if is_req else "F8FAFC")
    cell.alignment = left_wrap
    cell.border = border
ws.row_dimensions[2].height = 38

# Sample data rows 3–12
samples = [
    ("Kavya Enterprises",         "Kavya Deshmukh",   "Director",        "9876452345", "",           "kavya@kavyaent.com",         "https://kavyaent.com",             "SOLAR_DEVELOPER", "Pune",       "Maharashtra", "411001", "Office 201, Baner, Pune",           "WARM", "PROPOSAL_SENT",    "180000", "2026-07-15", "High install cost",         "200kW rooftop commercial",    "Met at Solar Expo"),
    ("GreenFuture Solar",         "Rajesh Mehta",     "MD",              "9876543210", "9123456789", "rajesh@greenfuture.in",       "https://greenfuture.in",           "EPC",             "Mumbai",     "Maharashtra", "400093", "Office 401, Andheri East",          "HOT",  "NEGOTIATION",      "500000", "2026-06-30", "Outdated tech stack",       "500kW utility project",       "Strong pipeline"),
    ("Aditya Renewables",         "Aditya Sharma",    "GM Operations",   "9988776655", "",           "aditya@adityarenewables.in",  "https://adityarenewables.in",      "EPC",             "Pune",       "Maharashtra", "411045", "Kothrud, Pune",                     "WARM", "DEMO_SCHEDULED",   "320000", "2026-08-01", "Manual monitoring issues",  "300kW industrial rooftop",    "Demo next week"),
    ("Vidya Solar EPC",           "Vidya Vidhate",    "CEO",             "9876425374", "",           "vidya@gmail.com",             "",                                 "EPC",             "Mumbai",     "Maharashtra", "400001", "Fort, Mumbai",                      "COLD", "CONTACTED",        "80000",  "2026-09-30", "Budget constraints",        "50kW residential cluster",    "Follow up Q3"),
    ("SunRise Energy",            "Priya Nair",       "CTO",             "9823456781", "9912345678", "priya@sunriseenergy.com",     "https://sunriseenergy.com",        "SOLAR_DEVELOPER", "Nashik",     "Maharashtra", "422001", "Gangapur Road, Nashik",             "HOT",  "QUALIFIED",        "750000", "2026-07-01", "Scalability",               "1MW ground mount",            "Very interested"),
    ("EcoWatt Solutions",         "Mohan Kulkarni",   "Director",        "9765432109", "",           "mohan@ecowatt.co.in",         "",                                 "O_AND_M",         "Nagpur",     "Maharashtra", "440001", "Civil Lines, Nagpur",               "WARM", "NEW",              "0",      "",           "",                          "O&M for 20 sites",            "Inbound inquiry"),
    ("BrightSun Industries",      "Sneha Joshi",      "Manager",         "9678901234", "",           "sneha@brightsun.com",         "https://brightsun.com",            "UTILITY",         "Aurangabad",  "Maharashtra", "431001", "MIDC Chikalthana, Aurangabad",      "COLD", "FUTURE_FOLLOW_UP", "200000", "2026-12-31", "Long approval cycle",       "Utility-scale feasibility",   "Revisit Dec 2026"),
    ("SolarMax EPC Pvt Ltd",      "Ravi Desai",       "VP Sales",        "9554321098", "9443210987", "ravi@solarmax.in",            "https://solarmax.in",              "EPC",             "Thane",      "Maharashtra", "400601", "Wagle Estate, Thane",               "HOT",  "DEMO_DONE",        "420000", "2026-06-15", "Post-install support gap",  "400kW factory rooftop",       "Proposal being prepared"),
    ("Namrata Pvt LTD",           "Namrata Rathi",    "CFO",             "9867345623", "",           "namrata@gmail.com",           "",                                 "SOLAR_DEVELOPER", "Mumbai",     "Maharashtra", "400050", "Bandra West, Mumbai",               "WARM", "WON",              "350000", "2026-05-30", "",                          "350kW mixed-use project",     "Contract signed"),
    ("TechGreen Solar",           "Ankit Patil",      "Project Lead",    "9443210001", "",           "ankit@techgreen.co",          "https://techgreen.co",             "EPC",             "Kolhapur",   "Maharashtra", "416001", "Rajarampuri, Kolhapur",             "COLD", "NOT_INTERESTED",   "0",      "",           "Went with competitor",      "",                            "Lost to competitor pricing"),
]

for row_idx, row_data in enumerate(samples, 3):
    for col_idx, val in enumerate(row_data, 1):
        cell = ws.cell(row=row_idx, column=col_idx, value=val)
        cell.font = DATA_FONT
        cell.alignment = left_wrap
        cell.border = border
        if row_idx % 2 == 0:
            cell.fill = PatternFill("solid", fgColor="F8FAFC")
    ws.row_dimensions[row_idx].height = 22

# Data validation dropdowns
def add_dv(ws, formula, col_letter, min_row=3, max_row=1002):
    dv = DataValidation(type="list", formula1=formula, allow_blank=True, showErrorMessage=True,
                        error="Invalid value. See allowed options in the note row.",
                        errorTitle="Invalid Input")
    ws.add_data_validation(dv)
    dv.sqref = f"{col_letter}{min_row}:{col_letter}{max_row}"

add_dv(ws, '"EPC,SOLAR_DEVELOPER,O_AND_M,UTILITY,DISTRIBUTOR,OTHER"', "H")
add_dv(ws, '"HOT,WARM,COLD"', "M")
add_dv(ws, '"NEW,CONTACTED,QUALIFIED,DEMO_SCHEDULED,DEMO_DONE,PROPOSAL_SENT,NEGOTIATION,WON,LOST,NOT_INTERESTED,FUTURE_FOLLOW_UP"', "N")

# ── Sheet 2: Instructions ────────────────────────────────────────────────────
wi = wb.create_sheet("Instructions")
wi.sheet_view.showGridLines = False
wi.column_dimensions["A"].width = 2
wi.column_dimensions["B"].width = 24
wi.column_dimensions["C"].width = 72

instructions = [
    ("", ""),
    ("SmartCRM – Lead Import Template", ""),
    ("", ""),
    ("HOW TO USE", ""),
    ("", ""),
    ("Step 1", "Go to the 'Leads Import' sheet"),
    ("Step 2", "Delete sample rows 3–12 or overwrite them with your data"),
    ("Step 3", "Fill all required fields (highlighted in blue in row 2)"),
    ("Step 4", "Save the file as .xlsx (do NOT change column headers)"),
    ("Step 5", "In SmartCRM Leads page → click 'Import Excel' → select this file"),
    ("Step 6", "Review the preview table → click 'Import All' to insert leads"),
    ("", ""),
    ("REQUIRED FIELDS", ""),
    ("", ""),
    ("company_name",    "Company / business name. Must not be empty."),
    ("contact_person",  "Full name of primary contact. Must not be empty."),
    ("", ""),
    ("ALLOWED VALUES", ""),
    ("", ""),
    ("customer_type",   "EPC | SOLAR_DEVELOPER | O_AND_M | UTILITY | DISTRIBUTOR | OTHER"),
    ("lead_priority",   "HOT | WARM | COLD   (default: WARM)"),
    ("lead_status",     "NEW | CONTACTED | QUALIFIED | DEMO_SCHEDULED | DEMO_DONE | PROPOSAL_SENT | NEGOTIATION | WON | LOST | NOT_INTERESTED | FUTURE_FOLLOW_UP   (default: NEW)"),
    ("", ""),
    ("DATE FORMAT",     "Use YYYY-MM-DD  e.g. 2026-07-15"),
    ("DEAL VALUE",      "Numbers only, no commas or ₹ symbol  e.g. 250000"),
    ("", ""),
    ("NOTES", ""),
    ("", ""),
    ("•", "Do NOT modify or delete the header row (row 1)"),
    ("•", "Do NOT add or remove columns"),
    ("•", "Maximum 500 rows per import (split larger files)"),
    ("•", "Duplicate company+contact combinations will be skipped"),
    ("•", "Columns not listed here (source_id, product_id, assigned_to) are set automatically"),
]

title_font   = Font(name="Arial", bold=True, size=14, color="1A56DB")
section_font = Font(name="Arial", bold=True, size=10, color="374151")
key_font     = Font(name="Arial", bold=True, size=9,  color="1E40AF")
val_font     = Font(name="Arial", size=9,            color="374151")
bullet_font  = Font(name="Arial", size=9,            color="6B7280")

for r, (key, val) in enumerate(instructions, 1):
    if key == "SmartCRM – Lead Import Template":
        c = wi.cell(row=r, column=2, value=key)
        c.font = title_font
        wi.row_dimensions[r].height = 28
    elif key in ("HOW TO USE","REQUIRED FIELDS","ALLOWED VALUES","NOTES","DATE FORMAT","DEAL VALUE"):
        c = wi.cell(row=r, column=2, value=key)
        c.font = section_font
        if val:
            v = wi.cell(row=r, column=3, value=val)
            v.font = val_font
        wi.row_dimensions[r].height = 20
    elif key.startswith("Step") or key in ("company_name","contact_person","customer_type","lead_priority","lead_status"):
        c = wi.cell(row=r, column=2, value=key)
        c.font = key_font
        v = wi.cell(row=r, column=3, value=val)
        v.font = val_font
        wi.row_dimensions[r].height = 18
    elif key == "•":
        c = wi.cell(row=r, column=2, value="•")
        c.font = bullet_font
        v = wi.cell(row=r, column=3, value=val)
        v.font = bullet_font
        wi.row_dimensions[r].height = 16
    else:
        wi.row_dimensions[r].height = 10

# Save to a local folder (Windows friendly)
output_dir = os.path.join(os.path.dirname(__file__), "outputs")
os.makedirs(output_dir, exist_ok=True)
output_path = os.path.join(output_dir, "SmartCRM_Lead_Import_Template.xlsx")
wb.save(output_path)

print(f"✅ Template generated successfully at: {output_path}")
print("📁 Copy this file to your frontend 'public/templates/' folder.")