import React, { forwardRef, useEffect, useState } from 'react';
import axios from 'axios';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faClockRotateLeft } from '@fortawesome/free-solid-svg-icons';
import { EuiToolTip } from '@elastic/eui';
import ConfirmDialog from './otpModal';
import {
  faClipboardList,
  faIdBadge,
  faNetworkWired,
  faPlusCircle,
  faUserCheck,
} from '@fortawesome/free-solid-svg-icons';
import MyCard from '../common/MyCard';
import {
  Card,
  CardContent,
  CardActions,
  Grid,
  Button,
  Typography,
  TextField,
  Dialog,
  DialogTitle,
  DialogActions,
  Paper,
  Fab,
  Box,
  Divider,
  Snackbar,
  AlertProps,
  Alert,
  DialogContent,
} from '@mui/material';
import { Icon } from '@iconify/react';
import { useSelectedAgents } from '../../contexts/selected-agents';

import {
  faCalendarPlus,
  faCalendarTimes,
  faClock,
} from '@fortawesome/free-solid-svg-icons';

import { storeAgentHistory, storeGlobalHistory } from './StoreHistory';
import useAdminCheck from './UseAdminCheck';
import RemainingTimer from './RemainingTimer';
import RecentLicenseActivity from './RecentActivity';

//lets a parent component access a DOM element inside a child component (for popup alert)
const SnackbarAlert = forwardRef<HTMLDivElement, AlertProps>(function SnackbarAlert(props, ref) {
  return <Alert elevation={6} ref={ref} {...props} />;
});

interface DBCardProps {
  title?: string;
  value?: React.ReactNode;
  icon?: any;
  iconColor?: string;
  iconBg?: string;
  tooltipText?: string;
  filterKey?: string;
  filterValue?: string;
  filterDisplayValue?: string;
  cardBg?: string;
  style?: React.CSSProperties;
}

interface LicenseData {
  'expiry.agent_count'?: string;
  'expiry.license_validity'?: any;
  'expiry.register_start'?: number;
}

interface LicenseGlobalViewProps {
  back: boolean;
  isAdmin:boolean;
  loggedInUser:string
}

type ActionType = 'increase' | 'extend' | 'revoke' | null;
type SuccessType = 'extend' | 'increase' | 'revoke' | null;
type ErrorType = 'extend' | 'increase' | 'revoke' | null;

const LicenseView: React.FC<LicenseGlobalViewProps> = ({ back, isAdmin, loggedInUser}) => {
  const [licensedata, setLicenseData] = useState<LicenseData>({});
  const [agents, setAgents] = useState<number | null>(null);
  const [agentNames, setAgentNames] = useState<string[]>([]);
  const [agentIds, setAgentIds] = useState<string[]>([]);
  const { selectedAgents } = useSelectedAgents();
  const [licenseValidity, setLicensevalidity] = useState('0');
  const [increaseValue, setIncreaseValue] = useState('');
  const [licensevalue, setLicensevalue] = useState('');
  const [startDate, setStartDate] = useState<{ date: string; time: string } | null>(null);
  const [expiry, setExpiry] = useState<{ date: string; time: string } | null>(null);
  const [activeAction, setActiveAction] = useState<ActionType>(null);
  const [success, setSuccess] = useState<SuccessType>(null);
  const [error, setError] = useState<ErrorType>(null);
  const [validationError, setValidationError] = useState(false);
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);

  const performedBy = loggedInUser; // replace with logged-in user

  const isInvalidNumber = (value: string) => Number(value) <= 0;

  const resetStatus = () => {
    setSuccess(null);
    setError(null);
  };
  
  const [remarksOpen, setRemarksOpen] = useState(false);
  const [otpOpen, setOtpOpen] = useState(false);
  const [remarks, setRemarks] = useState('');


    const { checkPermission, PermissionDialog } = useAdminCheck(isAdmin);

    const openConfirm = (action: ActionType) => {
    if(!checkPermission()) return;
    resetStatus();
    if (
      (action === 'extend' && isInvalidNumber(licensevalue)) ||
      (action === 'increase' && isInvalidNumber(increaseValue))
    ) {
      setValidationError(true);
      return;
    }


      setActiveAction(action);
      setRemarks('');
      setRemarksOpen(true); 
  };

  const closeConfirm = () => setActiveAction(null);

  const formatDateTime = (d: Date) => ({
    date: `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(
      2,
      '0'
    )}-${d.getFullYear()}`,
    time: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(
      2,
      '0'
    )}:${String(d.getSeconds()).padStart(2, '0')}`,
  });

  useEffect(() => {
    getLicenseValidity();
    getAgents();
    if (selectedAgents.length > 0) {
      getAgentnames();
    }
    if (selectedAgents.length === 0) {
      setAgentIds([]);
      setAgentNames([]);
    }
  }, [selectedAgents]);

  useEffect(() => {
  const timestamp = licensedata['expiry.register_start'];
  const validity = licensedata['expiry.license_validity'];
  if (timestamp === undefined || validity === undefined) return;

  const start = new Date(timestamp * 1000);
  const expiryMs = start.getTime() + validity * 24 * 60 * 60 * 1000;
  const expiryDate = new Date(expiryMs);

  setStartDate(formatDateTime(start));
  setExpiry(formatDateTime(expiryDate));
}, [licensedata]);

  const getAgentnames = async () => {
    const agentIds = selectedAgents.map((item) => item.id);
    const agentidList = agentIds.join(',');
    const payload = {
      method: 'GET',
      path: `/agents?agents_list=${agentidList}`,
      body: {},
      id: 'default',
    };
    const url = window.location.origin + '/api/request';
    const options = {
      method: 'POST',
      headers: { 'osd-xsrf': 'kibana', 'content-type': 'application/json' },
      url: url,
      data: payload,
    };
    const { data: response } = await axios(options);
    let agent_name: any[] | ((prevState: never[]) => never[]) = [];
    let agent_id: any[] | ((prevState: never[]) => never[]) = [];
    response.data?.affected_items.map((item: { id: any; name: any }) => {
      agent_id.push(item.id);
      agent_name.push(item.name);
    });
    setAgentIds(agent_id);
    setAgentNames(agent_name);
    console.log("Selected : ",agentNames)
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const days = Number(e.target.value);
    setLicensevalue(e.target.value);
    const currentValidity = Number(licensedata['expiry.license_validity'] ?? 0);
    if (days > 0) {
      setLicensevalidity(String(currentValidity + days));
    } else {
      setLicensevalidity('0');
    }
  };

  const IncreaseLicenses = async (value: string) => {
    const count = Number(value);
    const updatedLicenseData: LicenseData = {
      ...licensedata,
      'expiry.agent_count': String(Number(licensedata['expiry.agent_count'] ?? '0') + count),
    };
    // console.log(updatedLicenseData);
    const confContent = convertToConfFormat(updatedLicenseData);
    try {
      const payload = {
        method: 'PUT',
        path: `/manager/expiry`,
        body: { body: confContent.toString(), origin: 'raw' },
        id: 'default',
      };

      const url = window.location.origin + '/api/request';
      const options = {
        method: 'POST',
        headers: { 'osd-xsrf': 'kibana', 'content-type': 'application/json' },
        url: url,
        data: payload,
      };
      //   const rawData = await WzRequest.apiReq('PUT', `/manager/expiry`, {
      //     body: confContent.toString(),
      //     origin: 'raw',
      //   });
      await axios(options);
      console.log('LICENSE INCREASED');
      setLicenseData(updatedLicenseData);
      setIncreaseValue('');

      resetStatus();
      setSuccess('increase');
      await storeGlobalHistory(
        `License Increased by ${count}`,
        performedBy,
        remarks
      );

      setHistoryRefreshKey((prev) => prev + 1);
    } catch (error) {
      console.log(error, 'extenderror');
      resetStatus();
      setError('increase');
    }
  };

  const RevokeLicenses = async () => {
    const content = {
      agent_name: agentNames,
      agent_id: agentIds,
    };
    try {
      const payload = {
        method: 'PUT',
        path: `/manager/license_remove`,
        body: content,
        id: 'default',
      };

      const url = window.location.origin + '/api/request';
      const options = {
        method: 'POST',
        headers: { 'osd-xsrf': 'kibana', 'content-type': 'application/json' },
        url: url,
        data: payload,
      };
      await axios(options);
      console.log('LICENSE REVOKED');

      resetStatus();
      setSuccess('revoke');

      for (const agent of agentNames) {
      await storeAgentHistory(agent,performedBy,remarks);
      await storeGlobalHistory(`License Revoked: ${agent}`, performedBy, remarks);
      }
      setHistoryRefreshKey((prev) => prev + 1);
      getLicenseValidity();
      getAgents();
    } catch (error) {
      console.log(error, 'extenderror');
      resetStatus();
      setError('revoke');
    }
  };

  const ExtendLicense = async () => {
    if (!licensevalue || Number(licensevalue) <= 0) {
      setError('extend');
      return;
    }

    const modifiedData = modifyData(licensedata, licenseValidity);
    console.log(modifiedData, 'modified data');
    const confContent = convertToConfFormat(modifiedData);
    try {
      const payload = {
        method: 'PUT',
        path: `/manager/expiry`,
        body: { body: confContent.toString(), origin: 'raw' },
        id: 'default',
      };
      const url = window.location.origin + '/api/request';
      const options = {
        method: 'POST',
        headers: { 'osd-xsrf': 'kibana', 'content-type': 'application/json' },
        url: url,
        data: payload,
      };
      //   const rawData = await WzRequest.apiReq('PUT', `/manager/expiry`, {
      //     body: confContent.toString(),
      //     origin: 'raw',
      //   });
      await axios(options);
      console.log('LICENSE EXTENDED');

      resetStatus();
      setSuccess('extend');

      setLicensevalue('');
      await storeGlobalHistory(
  `License Extended by ${licensevalue} ${licensevalue === '1' ? 'day' : 'days'}`,
  performedBy,
  remarks
);

      setHistoryRefreshKey((prev) => prev + 1);

      getLicenseValidity();
    } catch (error) {
      console.log(error, 'extenderror');
      resetStatus();
      setError('extend');
    }
  };

  const actionConfig = {
    increase: {
      title: 'Increase License',
      msg: 'License Increase',
      task: () => IncreaseLicenses(increaseValue),
    },
    extend: {
      title: 'Extend License',
      msg: 'License Extend',
      task: ExtendLicense,
    },
    revoke: {
      title: 'Revoke License',
      msg: 'License Revoke',
      task: RevokeLicenses,
    },
  };

  // const modifyData = (data: LicenseData, newLicenseValidity: string) => {
  //   data['expiry.license_validity'] = newLicenseValidity;
  //   return data;
  // };
  const modifyData = (data: LicenseData, value: string): LicenseData => ({
    ...data,
    'expiry.license_validity': value,
  });

  const convertToConfFormat = (
    data: LicenseData | { [s: string]: unknown } | ArrayLike<unknown>
  ) => {
    return Object.entries(data)
      .map(([key, value]) => `${key}=${value}`)
      .join('\n');
  };

  const getLicenseValidity = async () => {
    try {
      const payload = {
        method: 'GET',
        path: `/manager/expiry`,
        body: {},
        id: 'default',
      };
      const url = window.location.origin + '/api/request';
      const options = {
        method: 'POST',
        headers: { 'osd-xsrf': 'kibana', 'content-type': 'application/json' },
        url: url,
        data: payload,
      };
      const { data: response } = await axios(options);
      // console.log(response.data, 'license data');
      setLicenseData(response.data?.affected_items[0]);
    } catch (error) {
      console.log(error, 'validError');
    }
  };

  const getAgents = async () => {
    try {
      const payload = {
        method: 'GET',
        path: '/agents/summary/status',
        body: {},
        id: 'default',
      };
      const url = window.location.origin + '/api/request';
      const options = {
        method: 'POST',
        headers: { 'osd-xsrf': 'kibana', 'content-type': 'application/json' },
        url: url,
        data: payload,
      };
      const { data: response } = await axios(options);
      // console.log(response.data, 'license agents');
      setAgents(Number(response.data?.total));
    } catch (e) {
      console.error('Error fetching data:', e);
    }
  };

  return (
    <div>
      {back && (
        <Grid container spacing={3} className="db-info_row" alignItems={'center'}>
          <Grid item lg={12} xs={12}>
            <MyCard
              style={{
                padding: '8px',
                background: '#fdfefe',
              }}
            >
              {/* Heading */}
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 600,
                  color: '#2c3e50',
                  fontSize: { xs: '1rem', sm: '1.25rem' },
                }}
              >
                License Overview
              </Typography>

              <Grid container spacing={3}>
                <Grid item xs={12} sm={6} md={4}>
                  <DBCard
                    title="Total"
                    value={
                      licensedata['expiry.agent_count'] ? licensedata['expiry.agent_count'] : '-'
                    }
                    icon={faIdBadge}
                    // tooltipText={`Total Softwares`}
                    filterValue="3"
                    style={{
                      boxShadow: 'none',
                    }}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <DBCard
                    title="Assigned"
                    value={agents ?? '-'}
                    icon={faUserCheck}
                    iconBg="#d5f5e3"
                    iconColor="#45b39d"
                    // tooltipText={`Total Dormant Endpoint: Endpoint not connected for more than 30 days`}
                    filterValue="0"
                    cardBg="linear-gradient(90deg, rgba(228,255,223,0.8491771708683473) 0%, rgba(255,255,255,1) 100%)"
                    style={{
                      boxShadow: 'none',
                    }}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <DBCard
                    title="Available"
                    value={
                      licensedata['expiry.agent_count']
                        ? Number(licensedata['expiry.agent_count'] ?? 0) - (agents ?? 0)
                        : '-'
                    }
                    icon={faClipboardList}
                    iconBg="#fcf3cf"
                    iconColor="#d68910"
                    // tooltipText={`Total Dormant Endpoint: Endpoint not connected for more than 30 days`}
                    filterValue="2"
                    cardBg="linear-gradient(90deg, rgba(255,255,223,0.938813025210084) 0%, rgba(255,255,255,1) 100%)"
                    style={{
                      boxShadow: 'none',
                    }}
                  />
                </Grid>
              </Grid>
            </MyCard>
          </Grid>
        </Grid>
      )}

      <Grid container spacing={4} className="db-info_row" alignItems={'center'}>
        {/* Heading */}

        <Grid item lg={12} xs={12}>
          <MyCard
            style={{
              padding: '8px',
              background: '#fdfefe',
              marginTop: '10px',
              marginBottom: '16px',
            }}
          >
            <Typography
              variant="h6"
              sx={{
                fontWeight: 600,
                color: '#2c3e50',
                fontSize: { xs: '1rem', sm: '1.25rem' },
              }}
            >
              Validity Status
            </Typography>
            <Grid container spacing={3}>
              <Grid item xs={12} sm={6} md={4}>
                <DBCard
                  title="Issue Date"
                  value={
                    startDate ? (
                      <>
                        <div>{startDate.date}</div>
                        <div style={{ fontSize: 15, color: '#666' }}>{startDate.time}</div>
                      </>
                    ) : (
                      '-'
                    )
                  }
                  icon={faCalendarPlus}
                  iconBg="#e8f4fd"
                  iconColor="#2e86de"
                  cardBg="linear-gradient(90deg, #e8f4fd 0%, #ffffff 100%)"
                  style={{ boxShadow: 'none' }}
                />
              </Grid>

              <Grid item xs={12} sm={6} md={4}>
                <DBCard
                  title="Expiry Date"
                  value={
                    expiry ? (
                      <>
                        <div>{expiry.date}</div>
                        <div style={{ fontSize: 15, color: '#666' }}>{expiry.time}</div>
                      </>
                    ):('-')
                  }
                  icon={faCalendarTimes}
                  iconBg="#fdecea"
                  iconColor="#c0392b"
                  cardBg="linear-gradient(90deg, #fdecea 0%, #ffffff 100%)"
                  style={{ boxShadow: 'none' }}
                />
              </Grid>

              <Grid item xs={12} sm={6} md={4}>
                <DBCard
                  title="Remaining Days"
                        value={expiry ? <RemainingTimer expiryDate={new Date(
            `${expiry.date.split('-').reverse().join('-')} ${expiry.time}`
          )} /> : '-'}
                  icon={faClock}
                  iconBg="#eafaf1"
                  iconColor="#27ae60"
                  cardBg="linear-gradient(90deg, #eafaf1 0%, #ffffff 100%)"
                  style={{ boxShadow: 'none' }}
                />
              </Grid>
            </Grid>
          </MyCard>
        </Grid>
      </Grid>

      <Grid container spacing={3} alignItems="stretch">
        {/* Recent Activty */}
        <Grid item xs={12} md={8}>
          <Paper
            elevation={0}
            sx={{
              height: '100%',
              p: 2.5,
              display: 'flex',
              flexDirection: 'column',
              borderRadius: '16px',
            }}
          >
            {/* Header */}
{/* 
             {back ? (
              <RecentActivityGlobal refreshKey={historyRefreshKey} />
            ) : (
              <RecentActivityAgent refreshKey={historyRefreshKey} />
            )}  */}
             <RecentLicenseActivity
  type={back ? 'adjustment' : 'revocation'}
  refreshKey={historyRefreshKey}
/>
          </Paper> 
        </Grid>

        <Grid item xs={12} md={4}>
          <Card
            className="licenseCard card-lm"
            sx={{
              height: '100%',
              p: { xs: 1.5, sm: 2 },
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
            }}
          >
            {/* ========== Increase Licenses Section ========== */}

            {back && (
              <Box>
                <CardContent sx={{ textAlign: 'center', pb: 1 }}>
                  <FontAwesomeIcon
                    icon={faPlusCircle}
                    size="2x"
                    style={{ color: '#0288d1', marginBottom: 8 }}
                  />

                  <Typography
                    variant="h5"
                    sx={{
                      fontWeight: 600,
                      fontSize: { xs: '1rem', sm: '1.25rem' },
                    }}
                  >
                    Increase Licenses
                  </Typography>

                  <Typography variant="body1" color="text.secondary">
                    Add more licenses to your account
                  </Typography>
                </CardContent>

                <CardActions
                  sx={{
                    display: 'flex',
                    flexDirection: { xs: 'column', sm: 'row' },
                    gap: 1.5,
                    justifyContent: 'center',
                    mt: 1,
                  }}
                >
                  <TextField
                    type="number"
                    placeholder="Count"
                    size="small"
                    value={increaseValue}
                    onChange={(e) => setIncreaseValue(e.target.value)}
                    inputProps={{ min: 1 }}
                    fullWidth
                    sx={{
                      maxWidth: { sm: 110 },
                    }}
                  />

                  <Button
                    variant="contained"
                    size="large"
                    fullWidth
                    onClick={() => openConfirm('increase')}
                    sx={{
                      textTransform: 'none',
                      fontWeight: 600,
                    }}
                  >
                    Increase
                  </Button>
                </CardActions>
              </Box>
            )}

            <Divider />

            {/* ========== Extend License Section ========== */}

            {back && (
              <Box>
                <CardContent sx={{ textAlign: 'center', pb: 1 }}>
                  <Icon
                    icon="mdi:calendar-clock"
                    style={{ fontSize: 36, color: '#0288d1', marginBottom: 8 }}
                  />

                  <Typography
                    variant="h5"
                    sx={{
                      fontWeight: 600,
                      fontSize: { xs: '1rem', sm: '1.25rem' },
                    }}
                  >
                    Extend License
                  </Typography>

                  <Typography variant="body1" color="text.secondary">
                    Increase license validity in days
                  </Typography>
                </CardContent>

                <CardActions
                  sx={{
                    display: 'flex',
                    flexDirection: { xs: 'column', sm: 'row' },
                    gap: 1.5,
                    justifyContent: 'center',
                    mt: 1,
                  }}
                >
                  <TextField
                    type="number"
                    placeholder="Days"
                    size="small"
                    value={licensevalue}
                    onChange={handleChange}
                    inputProps={{ min: 1 }}
                    fullWidth
                    sx={{
                      maxWidth: { sm: 110 },
                    }}
                  />

                  <Button
                    variant="contained"
                    size="large"
                    fullWidth
                    onClick={() => openConfirm('extend')}
                    sx={{
                      textTransform: 'none',
                      fontWeight: 600,
                    }}
                  >
                    Extend
                  </Button>
                </CardActions>
              </Box>
            )}

            {/* ========== Revoke License Section ========== */}

           {!back && (
  <Box>
    <CardContent sx={{ textAlign: 'center', pb: 1 }}>
      <Icon
        icon="mdi:trash-can-outline"
        style={{ fontSize: 36, color: '#d32f2f', marginBottom: 8 }}
      />

      <Typography
        variant="h5"
        sx={{ fontWeight: 600, fontSize: { xs: '1rem', sm: '1.25rem' } }}
      >
        Revoke License
      </Typography>

      <Typography variant="body2" color="text.secondary">
        Remove licenses for selected agents
      </Typography>
    </CardContent>

    {/* Button */}
    <CardActions
      sx={{
        display: 'flex',
        justifyContent: 'center',
        mt: 1,
      }}
    >
      <Button
        variant="contained"
        size="large"
        color='error'
        fullWidth
        onClick={() => openConfirm('revoke')}
        sx={{ textTransform: 'none', fontjWeight: 600 }}
      >
        Revoke {agentNames.length} {agentNames.length > 1 ? 'licenses' : 'license'}
      </Button>
    </CardActions>

    {/* Count BELOW button
    {agentNames?.length > 0 && (
      <Box sx={{ textAlign: 'center', mt: 0.5 }}>
        <Typography
          variant="caption"
          sx={{ fontWeight: 600, color: 'text.secondary' }}
        >
          {agentNames.length} agent{agentNames.length > 1 ? 's' : ''} selected
        </Typography>
      </Box>
    )} */}
  </Box>
)}

          </Card>
        </Grid>
      </Grid>

      {/* {activeAction && (
        <ConfirmDialog
          open
          onClose={closeConfirm}
          title={actionConfig[activeAction].title}
          actionMsg={actionConfig[activeAction].msg}
          PerformTask={actionConfig[activeAction].task}
        />
      )} */}
{activeAction && otpOpen && (
  <ConfirmDialog
    open={otpOpen}
    onClose={() => setOtpOpen(false)}
    title={actionConfig[activeAction].title}
    actionMsg={actionConfig[activeAction].msg}
    PerformTask={async () => {
      await actionConfig[activeAction].task();

      // you can pass remarks here to history
      console.log("Remarks:", remarks);

      setOtpOpen(false);
      setActiveAction(null);
    }}
  />
)}

      {/* Alerts  */}
      <Snackbar open={!!success} autoHideDuration={3000} onClose={() => setSuccess(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
>
        <SnackbarAlert severity="success">
          {success === 'extend' && 'License extended successfully!'}
          {success === 'increase' && 'License increased successfully!'}
          {success === 'revoke' && 'License revoked successfully!'}
        </SnackbarAlert>
      </Snackbar>
      <Snackbar open={!!error} autoHideDuration={3000} onClose={() => setError(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
>
        <SnackbarAlert severity="error">Operation failed. Please try again.</SnackbarAlert>
      </Snackbar>
      <Snackbar
        open={validationError}
        autoHideDuration={3000}
        onClose={() => setValidationError(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}

        >
        <SnackbarAlert severity="warning">Please enter a valid number</SnackbarAlert>
      </Snackbar>
        {/* Add the Permission Dialog here */} 
          <PermissionDialog/>

<Dialog
  open={remarksOpen}
  onClose={() => setRemarksOpen(false)}
  maxWidth="sm"
  fullWidth
  PaperProps={{ sx: { borderRadius: 3, px: 2 } }}
>
  <DialogTitle sx={{ fontWeight: 600, pb: 0 }}>
    Add Remarks
  </DialogTitle>

  <DialogContent sx={{ pt: 1 }}>
    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
      Please provide a reason for this action. It will be recorded for audit purposes.
    </Typography>

    <TextField
      autoFocus
      label="Remarks *"
      placeholder="Type your remarks here..."
      multiline
      rows={4}
      fullWidth
      value={remarks}
      onChange={(e) => {
  setRemarks(e.target.value.slice(0, 500));
}}

      // Logic: Only show error if the user typed something and then deleted it all
      // OR just remove the error prop entirely and rely on the disabled button.
      error={remarks.length > 0 && !remarks.trim()} 
      helperText={`${remarks.length}/500 characters`}
      FormHelperTextProps={{
        sx: { textAlign: "right" },
      }}
    />
  </DialogContent>

  <DialogActions sx={{ px: 3, pb: 2 }}>
    <Button
      onClick={() => setRemarksOpen(false)}
      color="inherit"
      sx={{ textTransform: "none" }}
    >
      Cancel
    </Button>

    <Button
      variant="contained"
      disableElevation
      // The button handles the "Required" logic perfectly without needing red text
      disabled={!remarks.trim()} 
      sx={{
        textTransform: "none",
        fontWeight: 600,
        px: 3,
      }}
      onClick={() => {
        const trimmedRemarks = remarks.trim();
        setRemarks(trimmedRemarks);
        setRemarksOpen(false);
        setOtpOpen(true);
      }}
    >
      Confirm & Proceed
    </Button>
  </DialogActions>
</Dialog>


    </div>
  );
};

function DBCard({
  title = '',
  value = '',
  icon = faNetworkWired,
  iconColor = '#1f618d',
  iconBg = '#bfedf5',
  tooltipText,
  cardBg = 'linear-gradient(90deg, rgba(223,250,255,1) 0%, rgba(255,255,255,1) 100%)',
  style = {},
}: DBCardProps) {
  return (
    <EuiToolTip position="top" content={<p>{tooltipText}</p>}>
      <div
        className="db-info-card"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '14px',
          minHeight: '90px',
          background: cardBg,
          ...style,
        }}
      >
        <div
          className="db-info-card_icon"
          style={{
            background: iconBg,
          }}
        >
          <FontAwesomeIcon icon={icon} color={iconColor} fontSize={'22px'} />{' '}
        </div>
        <div className="db-info-card_body">
          <div className="title">{title}</div>
          <div className="subtitle">{value}</div>
        </div>
      </div>
    </EuiToolTip>
  );
}

export default LicenseView;
