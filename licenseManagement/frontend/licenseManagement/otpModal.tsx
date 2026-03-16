import React, {
  useState,
  forwardRef,
  useEffect,
} from "react";
import {
  Dialog,
  Slide,
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
} from "@mui/material";
import { TransitionProps } from "@mui/material/transitions";
import { Icon } from "@iconify/react";
import { useOTP } from "../../contexts/otp-context";
import { validateOtp } from "../../utils/commons";

const Transition = forwardRef(function Transition(
  props: TransitionProps & { children: React.ReactElement },
  ref: React.Ref<unknown>
) {
  return <Slide direction="up" ref={ref} {...props} />;
});

interface SlideDialogProps {
  open: boolean;
  onClose: () => void;
  actionMsg: string;
  title: string;
  PerformTask: () => void;
}

const SlideDialog: React.FC<SlideDialogProps> = ({
  open,
  onClose,
  actionMsg,
  title,
  PerformTask,
}) => {
  const [inputOtp, setInputOtp] = useState("");
  const [isOtpValid, setIsOtpValid] = useState(false);

  const {
    isOtpSent,
    otpGenerationFailed,
    generateOTP,
    verifyOTP,
    isOtpVerified,
    otpVerificationFailed,
    isLoading,
    flushStates,
  } = useOTP();


  useEffect(() => {
  if (open) {
    flushStates?.();
    setInputOtp("");
    setIsOtpValid(false);
  }
}, [open]);


  /* ================= EXECUTE TASK AFTER OTP VERIFIED ================= */
 

  /* ================= OTP INPUT ================= */
  const handleOtpChange = 
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const value = event.target.value.replace(/\D/g, "");
      setInputOtp(value);
      setIsOtpValid(validateOtp(value));
    }
  ;

  /* ================= PRIMARY ACTION ================= */
  const handlePrimaryAction = async () => {
    try {
      if (!isOtpSent) {
        await generateOTP(actionMsg);
        return;
      }
     const success = await verifyOTP(inputOtp);

  console.log(success)
    if (success.message=="OTP verified successfully.") {
      await PerformTask();      // 🔥 called ONCE
      flushStates();
      onClose();
    }
    } catch (e) {
      console.error("OTP error:", e);
    }
  };

  /* ================= ENTER KEY ================= */
  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Enter" && !isLoading) {
      if (!isOtpSent || isOtpValid) {
        handlePrimaryAction();
      }
    }
  };

  /* ================= RESEND OTP ================= */
  const handleResendOtp =async () => {
    flushStates();
    setInputOtp("");
    setIsOtpValid(false);
    await generateOTP(actionMsg);
  };

  /* ================= RENDER ================= */
  return (
    <Dialog
      open={open}
      TransitionComponent={Transition}
      keepMounted
      onClose={!isLoading ? onClose : undefined}
      PaperProps={{
        sx: {
          borderRadius: 3,
          bgcolor: "#f9f9f9",
          minWidth: 380,
          position: "relative",
        },
      }}
    >
      {/* ================= HEADER ================= */}
      <Box
        sx={{
          px: 4,
          py: 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderBottom: "1px solid #e0e0e0",
          position: "relative",
        }}
      >
        <Typography variant="h6" fontWeight={600}>
          {title}
        </Typography>

        <Icon
          icon="line-md:menu-to-close-alt-transition"
          onClick={!isLoading ? onClose : undefined}
          style={{
            position: "absolute",
            right: 16,
            top: "50%",
            transform: "translateY(-50%)",
            color: "#9b0000",
            cursor: isLoading ? "not-allowed" : "pointer",
            fontSize: "1.4rem",
          }}
        />
      </Box>

      {/* ================= BODY ================= */}
      <Card sx={{ boxShadow: "none", bgcolor: "transparent" }}>
        <CardContent sx={{ px: 4, py: 3 }}>
          <Typography variant="h6" fontWeight="bold" textAlign="center" mb={1}>
            OTP Verification
          </Typography>

          {isOtpVerified ? (
            <Box textAlign="center" py={2}>
              <Icon
                icon="circle-flags:check"
                style={{ fontSize: "3rem", color: "#2e7d32" }}
              />
              <Typography
                variant="body2"
                fontWeight="bold"
                color="success.main"
                mt={1}
              >
                OTP verified successfully.
              </Typography>
            </Box>
          ) : (
            <>
              <Typography
                variant="body2"
                color="text.secondary"
                textAlign="center"
                mb={2}
              >
                {!isOtpSent
                  ? "An OTP will be sent to the administrator’s email address."
                  : "Enter the 6-digit code sent to your email."}
              </Typography>

              {isOtpSent && (
                <Box mt={2} mb={3}>
                  <TextField
                    fullWidth
                    autoFocus
                    value={inputOtp}
                    placeholder="· · · · · ·"
                    onChange={handleOtpChange}
                    onKeyDown={handleKeyDown}
                    disabled={isLoading}
                    inputProps={{
                      maxLength: 6,
                      style: {
                        textAlign: "center",
                        letterSpacing: "12px",
                        fontSize: "24px",
                        fontWeight: "bold",
                      },
                    }}
                  />
                </Box>
              )}

              {(otpGenerationFailed || otpVerificationFailed) && (
                <Typography
                  variant="body2"
                  color="error.main"
                  fontWeight={600}
                  textAlign="center"
                  mb={2}
                >
                  {otpGenerationFailed
                    ? "Failed to send OTP. Try again."
                    : "Invalid OTP code."}
                </Typography>
              )}

              {isOtpSent && (
                <Box textAlign="center" mb={3}>
                  <Typography variant="body2" color="text.secondary">
                    Didn’t receive it?{" "}
                    <Button
                      variant="text"
                      onClick={handleResendOtp}
                      disabled={isLoading}
                      sx={{
                        textTransform: "none",
                        fontWeight: 700,
                        p: 0,
                        minWidth: 0,
                        ml: 0.5,
                      }}
                    >
                      Resend OTP
                    </Button>
                  </Typography>
                </Box>
              )}

              <Button
                fullWidth
                variant="contained"
                color="success"
                size="large"
                onClick={handlePrimaryAction}
                disabled={isLoading || (isOtpSent && !isOtpValid)}
                sx={{
                  textTransform: "none",
                  borderRadius: 2,
                  height: 48,
                }}
              >
                {isLoading ? (
                  <Icon
                    icon="svg-spinners:bars-rotate-fade"
                    style={{ fontSize: "1.5rem" }}
                  />
                ) : isOtpSent ? (
                  "Verify OTP"
                ) : (
                  "Send OTP"
                )}
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </Dialog>
  );
};

export default SlideDialog;
