import React, { useEffect, useMemo, useState } from 'react';
import { useSelectedAgents } from '../contexts/selected-agents';
import axios from 'axios';
import TableWrapper from '../components/common/data-table/TableWrapper';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  Stack,
} from '@mui/material';
import { Icon } from '@iconify/react';
import ConfirmDialog from '../components/licenseManagement/otpModal';
import AgentSelectionTable from '../components/common/AgentSelectionTable';
import { routes_uem } from '../../routes';
import { InlineIcon } from '@iconify/react';
import '../components/styles/LicenseMgmt.scss';
import { useLocation } from 'react-router-dom';
import LicenseInfo from '../components/licenseManagement/LicenseInfo';
import { FilterProvider } from '../contexts/filter-context';
const breadcrumbs = [
  {
    label: 'Agent Inventory',
    icon: null,
    link: routes_uem.DEVICE_INVENTORY,
  },
  {
    label: 'License Management',
    icon: null,
    link: routes_uem.LICENSE_MANAGEMENT,
  },
];
const TITLE = 'License';

const LicenseManagement = () => {
  const location = useLocation();
  const [isContextual, setIsContextual] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const { selectedAgents, setSelectedAgents } = useSelectedAgents();
  const [saved, setSaved] = useState(false);
  const [agentName, setAgentName] = useState('');
  const back = selectedAgents.length === 0;
  const closeModal = () => {
    setIsModalVisible(false);
  };
  const showModal = (event: React.MouseEvent<HTMLButtonElement>) => {
    setIsModalVisible(true);
  };

  const [isAdmin, setIsAdmin] = useState(false);
  const [loggedInUser, setLoggedInUser] = useState('');
  const [userRole, setUserRole] = useState('');
  const getAccountInfo = async () => {
    try {
      const url = window.location.origin + '/api/v1/configuration/account';
      const options = {
        method: 'GET',
        headers: {
          'osd-xsrf': 'kibana',
          'Content-Type': 'application/json',
        },
        url: url,
      };
      const response = await axios(options);
      console.log('License AccountRESPONSE: ', response);
      if (response?.data) {
        // setIsAdmin(response.data.data.user_name=="testuseradmin")
        // setIsAdmin(response.data.data.backend_roles[0] == 'admin');
        // setLoggedInUser(response.data.backend_roles[0]);
        const data = response.data.data;
        const backendRoles = data.backend_roles || [];
        const securityRoles = data.roles || [];
        const hasAllAccess = securityRoles.includes('all_access');
        setIsAdmin(backendRoles.includes('admin'));
        setLoggedInUser(data.user_name);
        setUserRole(hasAllAccess ? 'all_access' : '');
      } else {
        console.log('error', response);
      }
    } catch (error) {
      console.error('Error fetching email:', error);
      throw error;
    }
  };
  useEffect(() => {
    getAccountInfo();
  }, []);

  const [otpOpen, setOtpOpen] = useState(false);
  const [showLicenseKey, setShowLicenseKey] = useState(false);
  const [licenseKey, setLicenseKey] = useState('');
  const fetchLicenseKey = async () => {
    try {
      const payload = {
        method: 'POST',
        path: '/OpenSearchEndpoint/license/get-key',
        body: {
          params: {
            user: isAdmin ? 'admin' : '',
            role: userRole,
          },
        },
      };
      const response = await axios({
        method: 'POST',
        url: '/api/analytic',
        headers: {
          'osd-xsrf': 'true',
          'Content-Type': 'application/json',
        },
        data: payload,
      });
      const key = response.data?.licenseKey;
      if (key) {
        setLicenseKey(key);
        setShowLicenseKey(true);
      }
      return key;
    } catch (err) {
      console.error('Failed to fetch license key', err);
      return null;
    }
  };

  useEffect(() => {
    console.log(selectedAgents, 'selectedagents(License');
    if (selectedAgents.length == 1) {
      getAgentnames();
      setSaved(true);
    }
  }, [selectedAgents]);

  const getAgentnames = async () => {
    const agentidList = selectedAgents[0].id;
    console.log(agentidList, 'listofagents(License');

    try {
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
      const agentData = response.data.affected_items;
      let agent_name: any[] = [];
      agentData.map((item: { name: any }) => {
        agent_name.push(item.name);
      });
      console.log(agent_name,"LICENDSE");
      setAgentName(agent_name[0]);
    } catch (e) {
      console.error('Error fetching data:', e);
    }
  };

 const finalBreadcrumbs = location.pathname.includes('/agent')
    ? [
        ...breadcrumbs,
        {
          label: 'Agent',
          icon: null,
          link: `${routes_uem.LICENSE_MANAGEMENT}/agent`,
        },
      ]
    : breadcrumbs;

  const handleApply = () => {
    setSaved(true);
    setIsContextual(true);
    closeModal();
  };

  const title_actions = [
    {
      item: (
        <Grid container direction="column" spacing={2} sx={{ height: '100%' }}>
          {/* Top Button */}
          <Grid item>
            <Button
              onClick={showModal}
              variant={selectedAgents.length === 0 ? 'outlined' : 'contained'}
              color="primary"
              endIcon={
                selectedAgents.length > 0 && (
                  <IconButton
                    size="small"
                    onClick={(e) => {
                      e.stopPropagation(); // prevent modal open
                      setSelectedAgents([]);
                    }}
                    sx={{ p: 0.3 }}
                  >
                    <Icon icon="iconamoon:close-bold" width="18" />
                  </IconButton>
                )
              }
              sx={{
                textTransform: 'none',
                fontWeight: 600,
                color: selectedAgents.length === 0 ? 'white' : 'rgb(26, 117, 150)',
                backgroundColor: selectedAgents.length > 0 ? 'white' : 'transparent',
                borderColor: selectedAgents.length === 0 ? 'white' : 'transparent',
                borderWidth: 2,
                '&:hover': {
                  backgroundColor:
                    selectedAgents.length === 0 ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.8)',
                },
              }}
            >
              <InlineIcon
                icon="hugeicons:cellular-network"
                style={{ marginRight: 8, fontSize: 20 }}
              />
              {selectedAgents.length > 1
                ? 'Multiple Selection'
                : selectedAgents.length === 1
                ? agentName
                : 'Explore Agents'}
            </Button>
          </Grid>

          <Dialog open={isModalVisible} onClose={closeModal} fullWidth maxWidth="lg">
            <DialogTitle>Select agent</DialogTitle>
            <DialogContent>
              <Box
                noValidate
                component="form"
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  m: 'auto',
                  width: 'fit-content',
                }}
              >
                <AgentSelectionTable />
              </Box>
            </DialogContent>
            <DialogActions>
              <Button onClick={handleApply}>Apply</Button>
            </DialogActions>
          </Dialog>
        </Grid>
      ),
    },
  ];

  const pre_actions = useMemo(() => {
    return [
      {
        item: (
          <Stack
            direction="row"
            alignItems="center"
            spacing={1}
            sx={{
              border: '1px solid rgba(255,255,255,0.5)',
              borderRadius: 1.5,
              px: 1.5,
              py: 0.6,
              backgroundColor: 'rgba(255,255,255,0.05)',
              transition: 'all 0.2s ease',
              '&:hover': {
                borderColor: '#fff',
                backgroundColor: 'rgba(255,255,255,0.1)',
              },
            }}
          >
            <Icon icon="mdi:key-variant" width="18" color="#90caf9" />

            <span
              style={{
                fontFamily: 'monospace',
                fontWeight: 700,
                letterSpacing: 1,
                color: '#fff',
              }}
            >
              {showLicenseKey ? licenseKey : 'XXXX-XXXX-XXXX-XXXX'}
            </span>

            <IconButton
              size="small"
              onClick={(e) => {
                e.stopPropagation();

                if (!showLicenseKey) {
                  setOtpOpen(true);
                } else {
                  setShowLicenseKey(false);
                }
              }}
              sx={{ color: '#fff' }}
            >
              <Icon icon={showLicenseKey ? 'mdi:eye-outline' : 'mdi:eye-off-outline'} width="18" />
            </IconButton>
          </Stack>
        ),
      },
    ];
  }, [showLicenseKey, licenseKey]);

  return (
    <FilterProvider searchMap={TITLE}>
      <TableWrapper
        key={isContextual ? 'contextual' : 'global'}
        title_actions={title_actions}
        pre_actions={pre_actions}
        title="License Management"
        noSearch
        breadcrumbs={finalBreadcrumbs}
        divider="none"
        tablecardstyle={{ background: 'unset' }}
      >
        <LicenseInfo back={back} isAdmin={isAdmin} loggedInUser={loggedInUser} />
      </TableWrapper>

      <ConfirmDialog
        open={otpOpen}
        onClose={() => setOtpOpen(false)}
        title="License Key"
        actionMsg="License Key Access"
        PerformTask={async () => {
          const key = await fetchLicenseKey();
          if (key) {
            setShowLicenseKey(true); // reveal key
            setOtpOpen(false); // close modal
          }
        }}
      />
    </FilterProvider>
  );
};

export default LicenseManagement;
