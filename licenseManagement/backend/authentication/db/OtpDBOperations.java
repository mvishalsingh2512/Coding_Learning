package com.cdot.opensearchendpoint.backend.authentication.db;

import com.cdot.opensearchendpoint.backend.configuration.GetJDBCConnection;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.concurrent.TimeUnit;

public class OtpDBOperations {
    String organization_name = "default";

    public void storeOtpAndIncrementRequestCount(String email, String action, String otpHash, long expiryTime, String sessionId) throws SQLException {
        String query = "INSERT INTO admin_action_otp_table (email, action, otp_hash, expiry_time, attempts, lockout_time, request_count, last_request_time, session_id) " +
                       "VALUES (?, ?, ?, ?, 0, 0, 1, ?, ?) " +
                       "ON CONFLICT (email, action) DO UPDATE SET " +
                       "otp_hash = EXCLUDED.otp_hash, " +
                       "expiry_time = EXCLUDED.expiry_time, " +
                       "attempts = 0, " +
                       "lockout_time = 0, " +
                       "request_count = admin_action_otp_table.request_count + 1, " +
                       "last_request_time = EXCLUDED.last_request_time, " +
                       "session_id = EXCLUDED.session_id";
        try (Connection conn = new GetJDBCConnection().fetchConnection(organization_name);
             PreparedStatement stmt = conn.prepareStatement(query)) {
            long now = System.currentTimeMillis();
            stmt.setString(1, email);
            stmt.setString(2, action);
            stmt.setString(3, otpHash);
            stmt.setLong(4, expiryTime);
            stmt.setLong(5, now);
            stmt.setString(6, sessionId);
            stmt.executeUpdate();
        }
    }

    public String getSessionId(String email, String action) throws SQLException {
        String query = "SELECT session_id FROM admin_action_otp_table WHERE email=? AND action=?";
        try (Connection conn = new GetJDBCConnection().fetchConnection(organization_name);
             PreparedStatement stmt = conn.prepareStatement(query)) {
            stmt.setString(1, email);
            stmt.setString(2, action);
            ResultSet rs = stmt.executeQuery();
            if (rs.next()) {
                return rs.getString("session_id");
            }
        }
        return null;
    }

    public String getOtpHash(String email, String action) throws SQLException {
        String query = "SELECT otp_hash FROM admin_action_otp_table WHERE email=? AND action=?";
        try (Connection conn = new GetJDBCConnection().fetchConnection(organization_name);
             PreparedStatement stmt = conn.prepareStatement(query)) {
            stmt.setString(1, email);
            stmt.setString(2, action);
            ResultSet rs = stmt.executeQuery();
            if (rs.next()) {
                return rs.getString("otp_hash");
            }
        }
        return null;
    }

    public long getOtpExpiryTime(String email, String action) throws SQLException {
        String query = "SELECT expiry_time FROM admin_action_otp_table WHERE email=? AND action=?";
        try (Connection conn = new GetJDBCConnection().fetchConnection(organization_name);
             PreparedStatement stmt = conn.prepareStatement(query)) {
            stmt.setString(1, email);
            stmt.setString(2, action);
            ResultSet rs = stmt.executeQuery();
            if (rs.next()) {
                long expiryTime = rs.getLong("expiry_time");
                return expiryTime;
            }
        } catch (SQLException e) {
            throw e;
        }
        return 0;
    }

    public int getOtpAttempts(String email, String action) throws SQLException {
        String query = "SELECT attempts FROM admin_action_otp_table WHERE email=? AND action=?";
        try (Connection conn = new GetJDBCConnection().fetchConnection(organization_name);
             PreparedStatement stmt = conn.prepareStatement(query)) {
            stmt.setString(1, email);
            stmt.setString(2, action);
            ResultSet rs = stmt.executeQuery();
            if (rs.next()) {
                int attempts = rs.getInt("attempts");
                return attempts;
            }
        } catch (SQLException e) {
            throw e;
        }
        return 0;
    }

    public void updateOtpAttempts(String email, int attempts, String action) throws SQLException {
        String query = "UPDATE admin_action_otp_table SET attempts=? WHERE email=? AND action=?";
        try (Connection conn = new GetJDBCConnection().fetchConnection(organization_name);
             PreparedStatement stmt = conn.prepareStatement(query)) {
            stmt.setInt(1, attempts);
            stmt.setString(2, email);
            stmt.setString(3, action);
            stmt.executeUpdate();
        } catch (SQLException e) {
            throw e;
        }
    }

    public long getLockoutTime(String email, String action) throws SQLException {
        String query = "SELECT lockout_time FROM admin_action_otp_table WHERE email=? AND action=?";
        try (Connection conn = new GetJDBCConnection().fetchConnection(organization_name);
             PreparedStatement stmt = conn.prepareStatement(query)) {
            stmt.setString(1, email);
            stmt.setString(2, action);
            ResultSet rs = stmt.executeQuery();
            if (rs.next()) {
                long lockoutTime = rs.getLong("lockout_time");
                return lockoutTime;
            }
        } catch (SQLException e) {
            throw e;
        }
        return 0;
    }

    public void updateLockoutTime(String email, long lockoutTime, String action) throws SQLException {
        String query = "UPDATE admin_action_otp_table SET lockout_time=? WHERE email=? AND action=?";
        try (Connection conn = new GetJDBCConnection().fetchConnection(organization_name);
             PreparedStatement stmt = conn.prepareStatement(query)) {
            stmt.setLong(1, lockoutTime);
            stmt.setString(2, email);
            stmt.setString(3, action);
            stmt.executeUpdate();
        } catch (SQLException e) {
            throw e;
        }
    }

    public void resetOtpAttempts(String email, String action) throws SQLException {
        String query = "UPDATE admin_action_otp_table SET attempts=0 WHERE email=? AND action=?";
        try (Connection conn = new GetJDBCConnection().fetchConnection(organization_name);
             PreparedStatement stmt = conn.prepareStatement(query)) {
            stmt.setString(1, email);
            stmt.setString(2, action);
            stmt.executeUpdate();
        } catch (SQLException e) {
            throw e;
        }
    }

    public int getOtpRequestCount(String email, String action) throws SQLException {
        String query = "SELECT request_count FROM admin_action_otp_table WHERE email=? AND last_request_time > ? AND action=?";
        try (Connection conn = new GetJDBCConnection().fetchConnection(organization_name);
             PreparedStatement stmt = conn.prepareStatement(query)) {
            stmt.setString(1, email);
            stmt.setLong(2, System.currentTimeMillis() - TimeUnit.MINUTES.toMillis(1));
            stmt.setString(3, action); 
            ResultSet rs = stmt.executeQuery();
            if (rs.next()) {
                int requestCount = rs.getInt("request_count");
                return requestCount;
            }
        } catch (SQLException e) {
            throw e;
        }
        return 0;
    }

    public void invalidateSessionId(String email, String action) throws SQLException {
        String query = "UPDATE admin_action_otp_table SET session_id=NULL WHERE email=? AND action=?";
        try (Connection conn = new GetJDBCConnection().fetchConnection(organization_name);
             PreparedStatement stmt = conn.prepareStatement(query)) {
            stmt.setString(1, email);
            stmt.setString(2, action);
            stmt.executeUpdate();
        }
    }
}