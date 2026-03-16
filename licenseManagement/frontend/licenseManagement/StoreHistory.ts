import axios from 'axios';

const ANALYTIC_API_URL = '/api/analytic';
const HEADERS = {
  'osd-xsrf': 'true',
  'Content-Type': 'application/json',
};

const postHistory = async (path: string, params: object, logMessage: string): Promise<void> => {
  try {
    await axios.post(ANALYTIC_API_URL, {
      method: 'POST',
      path,
      body: { params },
    }, { headers: HEADERS });

    console.log(logMessage);
  } catch (err) {
    console.error(`Error: ${logMessage.toLowerCase().replace('stored', 'failed')}`, err);
  }
};


export const storeGlobalHistory = async (
  action: string,
  performedBy: string | null,
  remarks: string
): Promise<void> => {
  await postHistory(
    '/OpenSearchEndpoint/store/license/adjustment-history',
    { action, performedBy, remarks },
    'Global history stored'
  );
};

export const storeAgentHistory = async (
  agentName: string,
  performedBy: string | null,
  remarks: string
): Promise<void> => {
  await postHistory(
    '/OpenSearchEndpoint/store/license/agent/revocation-history',
    { agentName, performedBy, remarks },
    'Agent history stored'
  );
};