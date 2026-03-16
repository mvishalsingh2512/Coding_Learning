import React, { useState } from "react";
import Dialog from "@mui/material/Dialog";
import Slide from "@mui/material/Slide";
import { TransitionProps } from "@mui/material/transitions";
import { Icon } from "@iconify/react";
import { useOTP } from '../../contexts/otp-context';
import { Box, Card, CardContent, Typography, TextField, Button } from "@mui/material";
import otp_email from '../../assets/images/otp_email.png'
import { validateOtp } from "../../utils/commons";

const Transition = React.forwardRef(function Transition(
  props: TransitionProps & { children: React.ReactElement<any, any> },
  ref: React.Ref<unknown>
) {
  return <Slide direction="up" ref={ref} {...props} />;
});

interface SlideDialogProps {
  open: boolean;
  onClose: () => void;
  actionMsg: string;
  title: string
}

const SlideDialog: React.FC<SlideDialogProps> = ({ open, onClose, actionMsg, title}) => {
  const [inputOtp, setInputOtp] = useState('');
  const [otpValidated, setOtpValidated] = useState(false);
  const {isOtpSent, otpGenerationFailed, generateOTP, verifyOTP, isOtpVerified, otpVerificationFailed, isLoading, flushStates} = useOTP();
   
  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if(isOtpSent) {
      setInputOtp(event.target.value);
      validateOtp(event.target.value) ? setOtpValidated(true) : setOtpValidated(false);
    }
  };

  const handleOnClick = () => {
    !isOtpSent ? 
    generateOTP(actionMsg) : 
    verifyOTP(inputOtp).then(() => {setInputOtp('')});
  }

  const handleResendOtp =async () => {
    flushStates();
    await generateOTP(actionMsg); 
  }
 
  return (
    <>
    <Dialog
      open={open}
      TransitionComponent={Transition}
      keepMounted
      onClose={(!isOtpSent) ? onClose : () => {return}}
      aria-describedby="slide-dialog-description"
      PaperProps={{
        sx: {
          borderRadius: "12px",
          boxShadow: "none",
          textAlign: "center",
          display:"flex",
          flexDirection:"row",
          alignItems: "center",
          justifyContent:"center",
          bgcolor:"#f9f9f9",
        },
      }}
    >
        <Icon icon="line-md:menu-to-close-alt-transition"
          onClick={(!isLoading) ? onClose : () => {return}}
          style={{
            position: "absolute",
            right: 6,
            top: 6,
            color: "#9b0000",
            cursor:"pointer",
            fontSize: "1.2rem",
          }}
        />
      <Box display="flex" flexDirection="column" alignItems="center" gap="10px" padding={3} >
          <img
            src={otp_email}
            alt="Logo"
            style={{
              width: "100%",
              height: "100%",
              objectFit: "contain",
            }}
            />
          <Typography variant="body1" fontWeight="bold" gutterBottom>
              {title}
          </Typography>   
      </Box>      
      <Card
        sx={{
          padding: 5,
          boxShadow: "none",
        }}
      >
        <CardContent>
          <Box>
              {(
                <Typography variant="h5" fontWeight="bold" gutterBottom>
                  {"OTP Verification"}
                </Typography>
              )}
              {isOtpVerified ? (
                <Typography variant="body2" fontWeight="bold" color="#29742d">
                  OTP Verified successfully.
                </Typography>
              ) : (
                <>
                  <Typography variant="body2" color="textSecondary">
                    {!isOtpSent ? "OTP will be sent to the administrator's email address." : "Enter the OTP sent to the email address."}
                  </Typography>
                  {otpGenerationFailed && (
                    <Typography variant="body2" fontWeight="bold" color="#9b0000" mt={2}>
                      OTP generation failed. Please try again.
                    </Typography>
                  )}
                  {otpVerificationFailed && (
                    <Typography variant="body2" fontWeight="bold" color="#9b0000" mt={2}>
                      OTP verification failed. Please try again.
                    </Typography>
                  )}
                </>
              )}
            </Box>

          {
            <>
            <Box mb={2} mt={3}>
                {!isOtpSent ?
                <></> :
                <TextField
                  fullWidth
                  variant="outlined"
                  value={inputOtp}
                  placeholder={"Enter OTP"}
                  inputProps={{
                    style: {
                      textAlign: "center",
                      letterSpacing: "8px",
                      fontSize: "18px",
                    },
                  }}
                  onChange={handleChange}
                /> }
            </Box>
            {isOtpSent &&          
            <Box textAlign="center" mb={2}>
              <Typography variant="body2" color="textSecondary">
                Didn’t receive the OTP?{" "}
                <span 
                style={{
                  color: "#3377d3",
                  fontWeight: "bold",
                  cursor: "pointer"
                }}
                onClick={handleResendOtp}
              >
                Resend OTP
              </span>
              </Typography>
            </Box>}
            <Button
              fullWidth
              variant="contained"
              color="success"
              sx={{
                textTransform: "none",
                fontSize: "16px",
                padding: "10px 0",
                borderRadius: 2,
              }}
              onClick={handleOnClick}
              disabled={isLoading || (isOtpSent && !otpValidated )}
            >
              {isLoading ? <Icon color="#29742d" icon="svg-spinners:bars-rotate-fade" style={{ fontSize: '1.5rem'}} /> : isOtpSent ? "Verify" : "Send OTP"}
            </Button>
            </>
          }
        </CardContent>
      </Card>
    </Dialog>
    </>

  );
};

export default SlideDialog;
