import React, { useState } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography } from '@mui/material';
import { Icon } from '@iconify/react';

const useAdminCheck = (isAdmin: boolean) => {
  const [isOpen, setIsOpen] = useState(false);

  // Returns TRUE if allowed, FALSE if blocked (and opens dialog)
  const checkPermission = (): boolean => {
    if (!isAdmin) {
      setIsOpen(true);
      return false;
    }
    return true;
  };

  const closeDialog = () => setIsOpen(false);

  const PermissionDialog = () => (
    <Dialog open={isOpen} onClose={closeDialog}>
      <DialogTitle sx={{ color: '#d32f2f', display: 'flex', alignItems: 'center', gap: 1 }}>
        <Icon icon="mdi:alert-circle" width="24" height="24" />
        Permission Denied
      </DialogTitle>
      <DialogContent>
        <Typography>
          You do not have permission to perform this action. 
          <strong> Required administrator access.</strong>
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={closeDialog} variant="contained" color="primary" autoFocus>
          OK
        </Button>
      </DialogActions>
    </Dialog>
  );

  return { checkPermission, PermissionDialog };
};

export default useAdminCheck;
