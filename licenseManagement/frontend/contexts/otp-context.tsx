import React, { createContext, useContext, useEffect, useState } from 'react';
import axios from 'axios';

interface OTPContextType {
  generateOTP: (actionMsg : string) => Promise<any>;
  isOtpSent: boolean;
  sessionId: string;
  email: string;
  otp: string;
  actionType: string;
  otpGenerationFailed: boolean;
  generationStatusMsg: string;
  verifyOTP: (otp: string) => Promise<any>;
  isOtpVerified: boolean;
  otpVerificationFailed: boolean;
  verificationStatusMsg: string;
  isLoading: boolean;
  flushStates: () => void;
}

const OTPContext = createContext<OTPContextType>({
  generateOTP: async () => {},
  isOtpSent: false,
  sessionId: '',
  email: '',
  otp: '',
  actionType: '',
  otpGenerationFailed: false,
  generationStatusMsg: '',
  verifyOTP: async () => {},
  isOtpVerified: false,
  otpVerificationFailed: false,
  verificationStatusMsg: '',
  isLoading: false,
  flushStates: () => {},
});

export const OTPProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [otpData, setOtpData] = useState({
    email: '',
    sessionId: '',
    actionType: '',
    otp: '',
  });

  const [flags, setFlags] = useState({
    isOtpSent: false,
    otpGenerationFailed: false,
    isOtpVerified: false,
    otpVerificationFailed: false,
    isLoading: false,
  });

  const [messages, setMessages] = useState({
    generationStatusMsg: '',
    verificationStatusMsg: '',
  });

  const flushStates = () => {
    setFlags((prev) => ({ ...prev, isOtpSent: false, otpGenerationFailed: false, isOtpVerified: false, otpVerificationFailed: false }));
    setOtpData({ email: '', sessionId: '', actionType: '', otp: '' });
    setMessages({ generationStatusMsg: '', verificationStatusMsg: '' });
  };

  const getEmail = async (): Promise<string> => {
    const cookies = document.cookie;
    const wzUser = cookies.split('; ').find((row) => row.startsWith('wz-user='))?.split('=')[1];
    if (!wzUser) throw new Error('Username not found in cookies');

    const response = await axios.get(`/api/v1/configuration/internalusers/${wzUser}`, {
      headers: {
        'osd-xsrf': 'true',
        'Content-Type': 'application/json',
      },
    });

    if (response?.status === 200 && response?.data?.attributes?.email) {
      return response.data.attributes.email;
    }
    throw new Error('Email not found in the response');
  };

  const generateOTP = async (actionMsg : string) => {
    try {
      setFlags((prev) => ({ ...prev, isLoading: true }));
      const email = await getEmail();

      const body = {
        email,
        action: actionMsg,
      };

      const response = await axios.post(
        '/api/analytic',
        {
          method: 'POST',
          path: `/OpenSearchEndpoint/generateAdminOtp`,
          body,
        },
        {
          headers: {
            'osd-xsrf': 'true',
            'Content-Type': 'application/json',
          },
        }
      );

      setOtpData({
        email,
        sessionId: response?.data?.session_id,
        actionType: response?.data?.action,
        otp: '',
      });

      setFlags({
        isOtpSent: true,
        otpGenerationFailed: false,
        isOtpVerified: false,
        otpVerificationFailed: false,
        isLoading: false,
      });

      setMessages((prev) => ({
        ...prev,
        generationStatusMsg: response?.data?.message,
      }));

      return response;
    } catch (error: any) {
      setFlags((prev) => ({
        ...prev,
        otpGenerationFailed: true,
        isLoading: false,
      }));

      const message =
        error?.response?.data?.message || 'Otp Generation Failed';
      setMessages((prev) => ({ ...prev, generationStatusMsg: message }));
      console.error('OTP Generation Error:', message);
    }
  };

  const verifyOTP = async (otp: string) => {
    setOtpData((prev) => ({ ...prev, otp }));
    try {
      setFlags((prev) => ({ ...prev, isLoading: true }));

      const response = await axios.post(
        '/api/analytic',
        {
          method: 'POST',
          path: `/OpenSearchEndpoint/verifyAdminOtp`,
          body: {
            email: otpData.email,
            otp,
            session_id: otpData.sessionId,
            action: otpData.actionType,
          },
        },
        {
          headers: {
            'osd-xsrf': 'true',
            'Content-Type': 'application/json',
          },
        }
      );

      setFlags((prev) => ({
        ...prev,
        isOtpVerified: true,
        isLoading: false,
        otpVerificationFailed: false,
      }));

      setMessages((prev) => ({
        ...prev,
        verificationStatusMsg: response?.data?.message,
      }));

      return {status: response.status, message: response.data.message, data: otpData};
    } catch (error: any) {
      setFlags((prev) => ({
        ...prev,
        otpVerificationFailed: true,
        isLoading: false,
      }));

      const message =
        error?.response?.data?.message || 'Otp Verification Failed';
      setMessages((prev) => ({ ...prev, verificationStatusMsg: message }));
      console.error('OTP Verification Error:', message);
    }
  };

  useEffect(() => {
    if (flags.isOtpVerified) {
      // Future: handle post-verification logic
    }
  }, [flags.isOtpVerified]);

  return (
    <OTPContext.Provider
      value={{
        generateOTP,
        isOtpSent: flags.isOtpSent,
        sessionId: otpData.sessionId,
        email: otpData.email,
        otp: otpData.otp,
        actionType: otpData.actionType,
        otpGenerationFailed: flags.otpGenerationFailed,
        generationStatusMsg: messages.generationStatusMsg,
        verifyOTP,
        isOtpVerified: flags.isOtpVerified,
        otpVerificationFailed: flags.otpVerificationFailed,
        verificationStatusMsg: messages.verificationStatusMsg,
        isLoading: flags.isLoading,
        flushStates,
      }}
    >
      {children}
    </OTPContext.Provider>
  );
};

export const useOTP = () => useContext(OTPContext);
