package com.cdot.opensearchendpoint.backend.authentication.servlet;

import com.cdot.opensearchendpoint.backend.configuration.Configuration;
import com.cdot.opensearchendpoint.backend.authentication.db.OtpDBOperations;
import java.io.IOException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Base64;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

import javax.servlet.ServletException;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

import org.json.JSONObject;

public class verifyAdminOtp extends HttpServlet {

    private String hashOtp(String otp) throws NoSuchAlgorithmException {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        byte[] hash = md.digest(otp.getBytes());
        return Base64.getEncoder().encodeToString(hash);
    }

    private long calculateLockoutDuration(int attempts) {
        if (attempts == 3) return TimeUnit.MINUTES.toMillis(30); 
        if (attempts == 6) return TimeUnit.HOURS.toMillis(1); 
        return TimeUnit.HOURS.toMillis(2); 
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        String requestBodyInString = request.getReader().lines().collect(Collectors.joining(System.lineSeparator()));
        JSONObject requestBody = new JSONObject(requestBodyInString);
        String email = requestBody.getString("email");
        String enteredOtp = requestBody.getString("otp");
        String sessionId = requestBody.getString("session_id");
        String action = requestBody.getString("action");
    
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
    
        if (email == null || email.trim().isEmpty() || sessionId == null || sessionId.trim().isEmpty() || action == null || action.trim().isEmpty()) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            response.getWriter().write(new JSONObject().put("message", "Email or session ID is missing or invalid.").toString());
            return;
        }
    
        try {
            OtpDBOperations db = new OtpDBOperations();
            long lockoutTime = db.getLockoutTime(email, action);
    
            if (System.currentTimeMillis() < lockoutTime) {
                long remainingLockoutTime = (lockoutTime - System.currentTimeMillis()) / 60000;
                response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                response.getWriter().write(new JSONObject().put("message", "Account is locked. Try again after " + remainingLockoutTime + " minutes.").toString());
                return;
            }
    
            String storedOtpHash = db.getOtpHash(email, action);
            long expiryTime = db.getOtpExpiryTime(email, action);
            int attempts = db.getOtpAttempts(email, action);
            String storedSessionId = db.getSessionId(email, action);

            if (!sessionId.equals(storedSessionId)) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.getWriter().write(new JSONObject().put("message", "Invalid session ID.").toString());
                return;
            }
    
            if (System.currentTimeMillis() > expiryTime) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.getWriter().write(new JSONObject().put("message", "OTP expired. Please request a new OTP.").toString());
                return;
            }
    
            if (hashOtp(enteredOtp).equals(storedOtpHash)) {
                db.resetOtpAttempts(email, action);
                if (action.equals("Dashboard Login")) {
                    db.invalidateSessionId(email, action);
                }else;
                String session_id = db.getSessionId(email, action) == null ? "null" : db.getSessionId(email, action);
                response.getWriter().write(new JSONObject()
                .put("message", "OTP verified successfully.")
                .put("session_id", session_id) 
                .toString()); 
            } else {
                attempts++;
                if (attempts >= Configuration.MAX_WRONG_OTP_SUBMISSION_ATTEMPTS) {
                    long lockoutDuration = calculateLockoutDuration(attempts);
                    long newLockoutTime = System.currentTimeMillis() + lockoutDuration;
                    db.updateLockoutTime(email, newLockoutTime, action);
                    LocalDateTime now = LocalDateTime.now();
                    DateTimeFormatter formatter = DateTimeFormatter.ofPattern("d MMMM yyyy, h:mm a");
                    String formattedDate = now.format(formatter);
                                        
                    String subject = "Account Locked Due to Failed OTP Attempts on TRINETRA Dashboard - " + formattedDate;

                    String body = "<html>"
                            + "<body>"
                            + "<p>Hi,</p>"
                            + "<p>Your account has been locked for <b>" + (lockoutDuration / 60000) + " minutes</b> due to "
                            + Configuration.MAX_WRONG_OTP_SUBMISSION_ATTEMPTS
                            + " failed OTP attempts while initiating admin actions from the TRINETRA Dashboard.</p>"
                            + Configuration.EMAIL_FOOTER_NEW
                            + "</body>"
                            + "</html>";

                    boolean mailSent;
    
                    if (Configuration.SEND_FROM_CDOT_EMAIL_ID) {
                        mailSent = generateAdminOtp.sendMailViaCdotGovMail(email, subject, body, Configuration.EMAIL_NOTIFICATION_ACCOUNT_LOCKED);
                    } else {
                        mailSent = generateAdminOtp.sendMail(email, subject, body, Configuration.EMAIL_NOTIFICATION_ACCOUNT_LOCKED);
                    }
    
                    if (mailSent) {
                        response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                        response.getWriter().write(new JSONObject().put("message", "Account locked. Try again later.").toString());
                    } else {
                        response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
                        response.getWriter().write(new JSONObject().put("message", "Failed to send account lock notification email.").toString());
                    }
                } else {
                    db.updateOtpAttempts(email, attempts, action);
                    response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                    response.getWriter().write(new JSONObject().put("message", "Invalid OTP. Attempts left: " + (Configuration.MAX_WRONG_OTP_SUBMISSION_ATTEMPTS - attempts)).toString());
                }
            }
        } catch (Exception e) {
            e.printStackTrace();
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            response.getWriter().write(new JSONObject().put("message", "An error occurred.").toString());
        }
    }
}
