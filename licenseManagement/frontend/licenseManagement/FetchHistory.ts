import axios from 'axios';

const ANALYTIC_BASE_URL = '/api/analytic';
const HEADERS = {
  'osd-xsrf': 'true',
  'Content-Type': 'application/json',
};

const analyticProxyRequest = async (path: string, params: object = {}) => {
  const payload = {
    method: 'POST',
    path: path,
    body: { params },
  };

  const response = await axios.post(ANALYTIC_BASE_URL, payload, { headers: HEADERS });
  return response.data;
};

const fetchHistoryList = async (
  path: string,
  offset: number,
  limit: number,
  search?: string | null,
  performedBy?: string | null
) => {
  try {
    const result = await analyticProxyRequest(path, {
      offset,
      limit,
      ...(search && { search }),
      ...(performedBy && { performedBy }),
    });

    return {
      data: result?.data || [],
      totalCount: result?.totalCount || 0,
    };
  } catch (err) {
    console.error(`Failed to fetch history from ${path}:`, err);
    return { data: [], totalCount: 0 };
  }
};

const fetchUserOptions = async (path: string, errorLabel: string) => {
  try {
    const result = await analyticProxyRequest(path);
    return (result?.data || []).map((user: string) => ({
      label: user,
      value: user,
    }));
  } catch (err) {
    console.error(`Failed to fetch ${errorLabel}:`, err);
    return [];
  }
};

export const fetchActivityHistory = (
  offset: number,
  limit: number,
  search?: string | null,
  performedBy?: string | null
) =>
  fetchHistoryList(
    '/OpenSearchEndpoint/license/adjustment-history',
    offset,
    limit,
    search,
    performedBy
  );

export const fetchRevocationHistory = (
  offset: number,
  limit: number,
  search?: string | null,
  performedBy?: string | null
) =>
  fetchHistoryList(
    '/OpenSearchEndpoint/license/agent/revocation-history',
    offset,
    limit,
    search,
    performedBy
  );

export const fetchAdjustmentPerformedBy = () =>
  fetchUserOptions('/OpenSearchEndpoint/license/adjustment/performed-by-users', 'adjustment users');

export const fetchRevocationPerformedBy = () =>
  fetchUserOptions('/OpenSearchEndpoint/license/revocation/performed-by-users', 'revocation users');
