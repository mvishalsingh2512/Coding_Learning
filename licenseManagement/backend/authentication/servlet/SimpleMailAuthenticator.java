/*
 * Click nbfs://nbhost/SystemFileSystem/Templates/Licenses/license-default.txt to change this license
 * Click nbfs://nbhost/SystemFileSystem/Templates/Classes/Class.java to edit this template
 */
package com.cdot.opensearchendpoint.backend.authentication.servlet;
import javax.mail.Authenticator;
import javax.mail.PasswordAuthentication;
/**
 *
 * @author hp
 */
public class SimpleMailAuthenticator extends Authenticator {
    private String username = null;
    private String  password = null;

    public SimpleMailAuthenticator(String username, String password) {
    this.username = username;
    this.password = password;

    }

    @Override
    public PasswordAuthentication getPasswordAuthentication() {
    return new PasswordAuthentication(username, password);

    } 
}
