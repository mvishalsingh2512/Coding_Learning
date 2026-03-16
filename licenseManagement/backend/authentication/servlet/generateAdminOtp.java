package com.cdot.opensearchendpoint.backend.authentication.servlet;

import com.cdot.opensearchendpoint.backend.configuration.Configuration;
import com.cdot.opensearchendpoint.backend.authentication.db.OtpDBOperations;
import java.io.IOException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

import javax.servlet.ServletException;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

import org.json.JSONObject;
import java.util.UUID;

import java.util.Properties;
import javax.mail.Message;
import javax.mail.MessagingException;
import javax.mail.Session;
import javax.mail.Transport;
import javax.mail.internet.InternetAddress;
import javax.mail.internet.MimeMessage;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

public class generateAdminOtp extends HttpServlet {
    private static final int SC_TOO_MANY_REQUESTS = 429; 

    public static String hashOtp(String otp) throws NoSuchAlgorithmException {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        byte[] hash = md.digest(otp.getBytes());
        return Base64.getEncoder().encodeToString(hash);
    }

    private boolean isLocked(long lockoutTime) {
        return System.currentTimeMillis() < lockoutTime;
    }

    public static boolean sendMail(String to_Send_Mail, String sub_, String body_, int operationId) {
        String from = Configuration.GMAIL_FROM_EMAIL_ID;
        String pwd = Configuration.GMAIL_FROM_EMAIL_PASSWORD;
        String sub = sub_;
        String body = body_;
        boolean status = false;
        MimeMessage msg;
        Properties p = new Properties();
        p.put("mail.smtp.host", "smtp.gmail.com");
        p.put("mail.smtp.port", "465");
        p.put("mail.smtp.auth", "true");
        p.put("mail.smtp.socketFactory.class", "javax.net.ssl.SSLSocketFactory");
        p.put("mail.smtp.ssl.checkserveridentity", true);
        p.put("mail.smtp.connectiontimeout", "5000");
        p.put("mail.smtp.timeout", "5000");

        Session session = Session.getInstance(p, new SimpleMailAuthenticator(from, pwd));
        try {
            String[] TorecipientList = to_Send_Mail.split(",");
            InternetAddress[] toRecipientAddress = new InternetAddress[TorecipientList.length];
            int counter = 0;
            for (String recipient : TorecipientList) {
                if (recipient != null && !recipient.equals("")) {
                    toRecipientAddress[counter] = new InternetAddress(
                            recipient.trim());
                    counter++;
                }
            }
            msg = new MimeMessage(session);
            msg.setFrom(new InternetAddress(from));
            msg.setRecipients(Message.RecipientType.TO, toRecipientAddress);
            msg.setSubject(sub, "UTF-8");
            //msg.setText(body);
            msg.setContent(body, "text/html;charset=UTF-8");
            System.out.println("Mail sending in process");
            Transport.send(msg);
            status = true;
            //System.out.println("Mail sent successfully");
        } catch (MessagingException e) {
            System.out.println("Mail not sent with error " + e);
            status = false;
        }
        return status;
    }

    public static boolean sendMailViaCdotGovMail(String to_Send_Mail, String sub_, String body_, int operationId) {
        String from = Configuration.CDOT_FROM_EMAIL_ID;
        String pwd = Configuration.CDOT_FROM_EMAIL_PASSWORD;
        String host = Configuration.CDOT_SMTP_HOST;
        String port = Configuration.CDOT_SMTP_PORT;
        String timeOut = Configuration.CDOT_SMTP_TIME_OUT;
        String sub = sub_;
        String body = body_;
        boolean status = false;
        MimeMessage msg;
        Properties p = new Properties();
        p.put("mail.smtp.host", host);
        p.put("mail.smtp.port", port);
        p.put("mail.smtp.auth", "true");
        p.put("mail.smtp.socketFactory.class", "javax.net.ssl.SSLSocketFactory");
        p.put("mail.smtp.ssl.checkserveridentity", true);
        p.put("mail.smtp.connectiontimeout",timeOut);
        p.put("mail.smtp.timeout", timeOut);
        Session session = Session.getInstance(p, new com.cdot.opensearchendpoint.backend.employeeInfo.servlet.SimpleMailAuthenticator(from, pwd));
        try {
            String[] TorecipientList = to_Send_Mail.split(",");
            InternetAddress[] toRecipientAddress = new InternetAddress[TorecipientList.length];
            int counter = 0;
            for (String recipient : TorecipientList) {
                if (recipient != null && !recipient.equals("")) {
                    toRecipientAddress[counter] = new InternetAddress(
                            recipient.trim());
                    counter++;
                }
            }
            msg = new MimeMessage(session);
            msg.setFrom(new InternetAddress(from));
            msg.setRecipients(Message.RecipientType.TO, toRecipientAddress);
            msg.setSubject(sub, "UTF-8");
            //msg.setText(body);
            msg.setContent(body, "text/html;charset=UTF-8");
            System.out.println("Mail sending in process");
            Transport.send(msg);
            status = true;
            //System.out.println("Mail sent successfully");
        } catch (MessagingException err) {
            System.out.println("Mail not sent with error " + err);
            status = false;
        }
        return status;
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
    
        String requestBodyInString = request.getReader().lines().collect(Collectors.joining(System.lineSeparator()));
        JSONObject requestBody = new JSONObject(requestBodyInString);
        String email = requestBody.getString("email");
        String action = requestBody.getString("action");
        
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
    
        if (email == null || email.trim().isEmpty() || action == null || action.trim().isEmpty()) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            response.getWriter().write(new JSONObject().put("message", "Email/Action parameter is missing or invalid .").toString());
            return;
        }
    
        try {
            OtpDBOperations db = new OtpDBOperations();
            long lockoutTime = db.getLockoutTime(email, action);
            if (isLocked(lockoutTime)) {
                response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                response.getWriter().write(new JSONObject().put("message", "Account is locked. Try again later.").toString());
                return;
            }
    
            int requestCount = db.getOtpRequestCount(email, action);
            if (requestCount >= 5) {
                response.setStatus(SC_TOO_MANY_REQUESTS);
                response.getWriter().write(new JSONObject().put("message", "Too many OTP requests. Please try again later.").toString());
                return;
            }
    
            long expiryTime = System.currentTimeMillis() + TimeUnit.MINUTES.toMillis(5); 
            String sessionId = UUID.randomUUID().toString();
            
            // Check if otpType is "none" - use default passcode without sending email
            if ("none".equalsIgnoreCase(Configuration.otpType)) {
                String otpHash = hashOtp(Configuration.ADMIN_OTP_PASSCODE);
                db.storeOtpAndIncrementRequestCount(email, action, otpHash, expiryTime, sessionId);
                
                JSONObject responseJson = new JSONObject();
                responseJson.put("message", "OTP generated successfully.");
                responseJson.put("session_id", sessionId); 
                responseJson.put("action", action); 
                response.getWriter().write(responseJson.toString());
                return;
            }
            
            // Generate random OTP for email-based flow
            SecureRandom random = new SecureRandom();
            String otp = String.valueOf(100000 + random.nextInt(900000));
            String otpHash = hashOtp(otp);
            
            LocalDateTime now = LocalDateTime.now();
            DateTimeFormatter formatter = DateTimeFormatter.ofPattern("d MMMM yyyy, h:mm a");
            
            String formattedDate = now.format(formatter);
         String subject = "Your One-Time Password (OTP) for " 
        + action 
        + (action.contains("Login") ? " on " : " from ")
        + "TRINETRA Dashboard | " 
        + formattedDate;

        String body = "<html>"
        + "<body style='font-family: Arial, sans-serif; color: #333;'>"
        + "<p>Dear User,</p>"
        + "<p>Please use the following One-Time Password (OTP) to complete your "
        + action.toLowerCase()
        + (action.contains("Login") ? " on " : " from ")
        + "the <strong>TRINETRA Dashboard</strong>:</p>"
        + "<p style='font-size: 18px; font-weight: bold; letter-spacing: 1px;'>"
        + otp
        + "</p>"
        + "<p>This OTP is valid for a limited time. Do not share it with anyone for security reasons.</p>"
        + Configuration.EMAIL_BODY_CONSTANT
        + Configuration.EMAIL_FOOTER_NEW
        + "</body>"
        + "</html>";

    
            // Store OTP in database regardless of email status
            db.storeOtpAndIncrementRequestCount(email, action, otpHash, expiryTime, sessionId);
            
            // Attempt to send email (non-blocking)
            boolean mailSent = false;
            try {
                if (Configuration.SEND_FROM_CDOT_EMAIL_ID) {
                    mailSent = sendMailViaCdotGovMail(email, subject, body, Configuration.EMAIL_NOTIFICATION_ACCOUNT_LOCKED);
                } else {
                    mailSent = sendMail(email, subject, body, Configuration.EMAIL_NOTIFICATION_ACCOUNT_LOCKED);
                }
            } catch (Exception emailException) {
                System.out.println("Email sending failed: " + emailException.getMessage());
            }
            
            JSONObject responseJson = new JSONObject();
            responseJson.put("message", mailSent ? "OTP sent to your email." : "OTP generated. Email may not have been sent.");
            responseJson.put("session_id", sessionId); 
            responseJson.put("action", action); 
            response.getWriter().write(responseJson.toString());
        } catch (Exception e) {
            e.printStackTrace();
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            response.getWriter().write(new JSONObject().put("message", "An error occurred.").toString());
        }
    }
}
