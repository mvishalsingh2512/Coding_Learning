import * as React from 'react';
import {
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Chip,
  Box,
  Typography,
} from '@mui/material';
import { platformDate } from '../../utils/date-util';
import { FilterProvider, useFilter } from '../../contexts/filter-context';
import { SearchInput } from '../common/data-table/search';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faClockRotateLeft } from '@fortawesome/free-solid-svg-icons';
import DynamicFilters from '../common/data-table/dynamic-filters';
import Mount from '../../hocs/Mount';

import {
  fetchActivityHistory,
  fetchAdjustmentPerformedBy,
  fetchRevocationHistory,
  fetchRevocationPerformedBy,
} from './FetchHistory';

const performedByLabel = (value: string) => value || '-';

type ActivityType = 'adjustment' | 'revocation';

interface Props {
  refreshKey: number;
  type: ActivityType;
}

const RecentLicenseActivityInner: React.FC<Props> = ({ refreshKey, type }) => {
  const TITLE = type === 'adjustment' ? 'LicenseGlobal' : 'LicenseContextual';

  const [rows, setRows] = React.useState<any[]>([]);
  const [page, setPage] = React.useState(0);
  const [rowsPerPage, setRowsPerPage] = React.useState(8);
  const [totalCount, setTotalCount] = React.useState(0);
  const [loading, setLoading] = React.useState(false);

  const { searchFilter, filter } = useFilter();
  const performedBy = filter[TITLE]?.performedBy;

  const safePage = Number.isFinite(page) ? page : 0;
  const safeRowsPerPage = Number.isFinite(rowsPerPage) ? rowsPerPage : 8;
  const safeTotalCount = Number.isFinite(totalCount) ? totalCount : 0;

  const [performedByOptions, setPerformedByOptions] = React.useState<
    { label: string; value: string }[]
  >([]);

  const filterConfig = React.useMemo(() => {
    if (!performedByOptions.length) return [];
    return [
      {
        type: 'select',
        label: 'Performed By',
        name: 'performedBy',
        options: performedByOptions,
      },
    ];
  }, [performedByOptions]);

  /* ================= LOAD DROPDOWN ================= */

  React.useEffect(() => {
    const loadPerformedBy = async () => {
      const options =
        type === 'adjustment'
          ? await fetchAdjustmentPerformedBy()
          : await fetchRevocationPerformedBy();
      setPerformedByOptions(options);
    };
    loadPerformedBy();
  }, [type, refreshKey]);

  /* ================= LOAD HISTORY ================= */

  React.useEffect(() => {
    setPage(0);
  }, [refreshKey]);

  React.useEffect(() => {
    const loadHistory = async () => {
      try {
        setLoading(true);
        const res =
          type === 'adjustment'
            ? await fetchActivityHistory(
                page * rowsPerPage,
                rowsPerPage,
                searchFilter[TITLE],
                performedBy
              )
            : await fetchRevocationHistory(
                page * rowsPerPage,
                rowsPerPage,
                searchFilter[TITLE],
                performedBy
              );

        setRows(res.data);
        setTotalCount(res.totalCount);
      } catch (err) {
        console.error('Failed to load history', err);
      } finally {
        setLoading(false);
      }
    };

    loadHistory();
  }, [refreshKey, page, rowsPerPage, searchFilter[TITLE], performedBy, type]);

  /* ================= RENDER ================= */

  return (
    <>
      {/* Header */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 2,
          mb: 2,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <FontAwesomeIcon
            icon={faClockRotateLeft}
            style={{
              fontSize: 24,
              color: type === 'adjustment' ? '#1976d2' : '#d32f2f', // 🔵 blue / 🔴 red
            }}
          />

          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            {type === 'adjustment' ? 'Recent Activity' : 'Recent Revoked Activity'}
          </Typography>
        </Box>

        <Box
          sx={{
            display: 'flex',
            gap: 2,
            width: { xs: '100%', md: 'auto' },
            flexDirection: { xs: 'column', md: 'row' },
          }}
        >
          {/* Search */}
          <Box
            sx={{
              width: { xs: '100%', md: 256 },
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 1.5,
              px: 1,
              transition: 'all 0.25s ease',

              '&:hover': {
                borderColor: 'primary.main',
              },

              '&:focus-within': {
                width: { xs: '100%', md: 360 },
                borderColor: 'primary.main',
                boxShadow: '0 0 0 2px rgba(25,118,210,.15)',
              },
            }}
          >
            <SearchInput searchMap={TITLE} setPage={setPage} />
          </Box>

          <Mount hasContent={false} permission={!!filterConfig?.length}>
            <DynamicFilters filterConfig={filterConfig} searchMap={TITLE} setPage={setPage} />
          </Mount>
        </Box>
      </Box>

      {/* Table */}
      <Paper
        sx={{
          width: '100%',
          borderRadius: 2,
          overflowX: 'auto',
        }}
      >
        <TableContainer sx={{ overflowX: 'auto' }}>
          <Table stickyHeader size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 600 }}>Timestamp</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>
                  {type === 'adjustment' ? 'Action' : 'Agent Name'}
                </TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Performed By</TableCell>
                <TableCell
                  sx={{
                    fontWeight: 600,
                    display: { xs: 'none', md: 'table-cell' },
                  }}
                >
                  Remarks
                </TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {rows.map((row, index) => (
                <TableRow key={index} hover>
                  {/* Timestamp */}
                  <TableCell sx={{ minWidth: 140 }}>
                    <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                      <Typography variant="body2" fontWeight={500}>
                        {platformDate(row.timestamp, 'DD MMM YYYY')}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {platformDate(row.timestamp, 'HH:mm:ss')}
                      </Typography>
                    </Box>
                  </TableCell>
                  {/* Action / Agent */}
                  <TableCell>
                    {type === 'adjustment' ? (
                      <Chip
                        label={row?.action || '-'}
                        size="small"
                        sx={{
                          borderRadius: '6px',
                          fontWeight: 600,
                          fontSize: '0.75rem',
                          px: 0.5,

                          ...(row?.action?.includes('Increased')
                            ? {
                                backgroundColor: '#ecfdf5',
                                color: '#065f46',
                                border: '1px solid #a7f3d0',
                              }
                            : row?.action?.includes('Extended')
                            ? {
                                backgroundColor: '#fff7ed',
                                color: '#9a3412',
                                border: '1px solid #ffedd5',
                              }
                                        : row?.action?.includes('Revoked')
                                        ? {
                                            backgroundColor: '#fef2f2',
                                            color: '#991b1b',
                                            border: '1px solid #fecaca',
                                          }
                                      : {
                                          backgroundColor: '#f3f4f6',
                                          color: '#374151',
                                          border: '1px solid #e5e7eb',
                                        }),
                        }}
                      />
                    ) : (
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {row?.agentName || '-'}
                      </Typography>
                    )}
                  </TableCell>

                  {/* Performed By */}
                  <TableCell>
                    <Typography variant="body2">{performedByLabel(row.performedBy)}</Typography>
                  </TableCell>

                  {/* Remarks (Hidden on Mobile) */}
                  <TableCell
                    sx={{
                      display: { xs: 'none', md: 'table-cell' },
                      maxWidth: 320,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                    title={row.remarks}
                  >
                    {row.remarks || '-'}
                  </TableCell>
                </TableRow>
              ))}

              {!loading && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} align="center">
                    No activity found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <TablePagination
          rowsPerPageOptions={[8, 10, 25]}
          component="div"
          count={safeTotalCount}
          rowsPerPage={safeRowsPerPage}
          page={safePage}
          onPageChange={(_, newPage) => setPage(newPage)}
          onRowsPerPageChange={(e) => {
            const value = parseInt(e.target.value, 10);
            setRowsPerPage(Number.isFinite(value) ? value : 8);
            setPage(0);
          }}
        />
      </Paper>
    </>
  );
};

/* ================= WRAPPER ================= */

const RecentLicenseActivity: React.FC<Props> = (props) => (
  <FilterProvider searchMap={props.type === 'adjustment' ? 'LicenseGlobal' : 'LicenseContextual'}>
    <RecentLicenseActivityInner {...props} />
  </FilterProvider>
);

export default RecentLicenseActivity;
