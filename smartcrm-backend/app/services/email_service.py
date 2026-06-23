import os
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

def send_email(to_email: str, subject: str, body: str):
    try:
        smtp_server = os.getenv("SMTP_SERVER", "smtp.gmail.com")
        smtp_port = int(os.getenv("SMTP_PORT", "587"))
        smtp_username = os.getenv("SMTP_USERNAME", "")
        smtp_password = os.getenv("SMTP_PASSWORD", "")
        
        if not smtp_username or not smtp_password:
            print(f"Email credentials not configured. OTP for {to_email}: Would be sent here in production.")
            return False
        
        msg = MIMEMultipart()
        msg["From"] = smtp_username
        msg["To"] = to_email
        msg["Subject"] = subject
        
        msg.attach(MIMEText(body, "html"))
        
        with smtplib.SMTP(smtp_server, smtp_port) as server:
            server.starttls()
            server.login(smtp_username, smtp_password)
            server.send_message(msg)
            
        print(f"✅ Email sent successfully to {to_email}")
        return True
    except Exception as e:
        print(f"Email error: {e}")
        return False

def send_otp_email(to_email: str, full_name: str, otp: str):
    # Always print OTP to console for testing/debugging
    print(f"\n{'='*60}")
    print(f"🔐 PASSWORD RESET OTP")
    print(f"To: {to_email}")
    print(f"User: {full_name}")
    print(f"OTP: {otp}")
    print(f"Valid for: 5 minutes")
    print(f"{'='*60}\n")
    
    subject = "Password Reset OTP - SmartCRM"
    
    body = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body {{ font-family: Arial, sans-serif; }}
            .container {{ max-width: 500px; margin: auto; padding: 20px; }}
            .header {{ background: linear-gradient(135deg, #4f46e5, #7c3aed); color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; }}
            .content {{ background: #f8fafc; padding: 30px; text-align: center; border-radius: 0 0 10px 10px; }}
            .otp {{ font-size: 32px; font-weight: bold; color: #4f46e5; letter-spacing: 5px; margin: 20px 0; }}
            .footer {{ font-size: 12px; color: #64748b; text-align: center; margin-top: 20px; }}
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h2>SmartCRM</h2>
                <p>GenIntel Technologies</p>
            </div>
            <div class="content">
                <h3>Hello {full_name},</h3>
                <p>You requested to reset your password. Use the OTP below to proceed:</p>
                <div class="otp">{otp}</div>
                <p>This OTP is valid for <strong>5 minutes</strong>.</p>
                <p>If you didn't request this, please ignore this email.</p>
            </div>
            <div class="footer">
                <p>&copy; 2026 SmartCRM. All rights reserved.</p>
            </div>
        </div>
    </body>
    </html>
    """
    
    return send_email(to_email, subject, body)