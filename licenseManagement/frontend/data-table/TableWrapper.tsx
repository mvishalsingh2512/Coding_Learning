import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  Box,
  Breadcrumbs,
  Chip,
  emphasize,
  IconButton,
  Link,
  Stack,
  styled,
  Typography,
} from '@mui/material';
import React from 'react';
import { LinkProps, Link as RouterLink } from 'react-router-dom';
import { Icon } from '@iconify/react';
import Loader from '../loader';
import { SearchInput } from './search';
import DynamicFilters from './dynamic-filters';
import RefreshButton from '../refresh-button';
import Mount from '../../../hocs/Mount';
import { useEventsContext } from '../alerts/EventsContext';

const StyledBreadcrumb = styled(Chip)(({ theme }) => {
  const backgroundColor =
    theme.palette.mode === 'light' ? theme.palette.common.white : theme.palette.grey[800];
  return {
    backgroundColor,
    height: theme.spacing(3),
    color: theme.palette.text.primary,
    fontWeight: theme.typography.fontWeightRegular,
    '&:hover, &:focus': {
      backgroundColor: emphasize(backgroundColor, 0.06),
    },
    '&:active': {
      boxShadow: theme.shadows[1],
      backgroundColor: emphasize(backgroundColor, 0.12),
    },
  };
});

const LinkRouter = React.forwardRef<HTMLAnchorElement, Omit<LinkProps, 'component'>>(
  (props, ref) => {
    return <Link {...props} component={RouterLink} ref={ref} />;
  }
);

export const StyledCard = styled(Box)(({ theme }) => {
  const backgroundColor =
    theme.palette.mode === 'light' ? theme.palette.common.white : theme.palette.common.white;
  return {
    backgroundColor,
    borderRadius: '12px',
    paddingTop: theme.spacing(2),
    paddingBottom: theme.spacing(2),
    paddingLeft: theme.spacing(2),
    paddingRight: theme.spacing(2),
  };
});

import { ReactNode } from 'react';
import Divider from '../divider-comp';

interface TableWrapperProps {
  children: ReactNode;
  headerInfo?: ReactNode;
  title?: string;
  breadcrumbs?: { link: string; label: string; icon?: any }[];
  actions?: { item: ReactNode }[];
  pre_actions?: { item: ReactNode }[];
  //onRefresh?: () => void;
  loading?: boolean;
  filterConfig?: any[];
  searchMap?: string;
  noSearch?: boolean;
  tablecardstyle?: React.CSSProperties;
  tableheaderstyle?: React.CSSProperties;
  refreshIcon?: string;
  divider?: string;
  title_actions?: { item: ReactNode }[];
  noStyle?: boolean;
  vmSelectionOption?: boolean;
  setPage?: any;
}

const TableWrapper: React.FC<TableWrapperProps> = ({
  children,
  title = '',
  breadcrumbs = [],
  actions = [],
  pre_actions = [],
  // onRefresh,
  loading = false,
  filterConfig = [],
  searchMap = '',
  noSearch = false,
  headerInfo,
  tablecardstyle,
  tableheaderstyle,
  refreshIcon = 'false',
  divider = null,
  title_actions = [],
  noStyle = false,
  setPage,
  vmSelectionOption,
}) => {
  const { setRefreshCount } = useEventsContext();
  const onRefresh = () => {
    setRefreshCount((count) => count + 1);
  };

  return (
    <Box sx={{ position: 'relative' }}>
      <StyledCard
        sx={{
          mb: 3,
          background: '#1a759f',
          ...tableheaderstyle,
        }}
      >
        {/* title */}
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Stack direction="row" alignItems="center">
            {title && (
              <Typography
                variant="h6"
                color="white"
                fontWeight={500}
                sx={{
                  color: tableheaderstyle?.background ? '#000' : '#fff',
                }}
              >
                {title}
              </Typography>
            )}
            {/* {title &&
              (refreshIcon == 'false' ? null : (
                <IconButton
                  onClick={onRefresh}
                  sx={{
                    ml: 1,
                    position: 'relative',
                  }}
                >
                  <>
                    <Loader loading={loading} size="md" />
                    <Icon
                      className={loading ? 'rotate-animation' : ''}
                      icon="el:refresh"
                      width={20}
                      color={tableheaderstyle?.background ? '#000' : '#fff'}
                    />
                  </>
                </IconButton>
              ))} */}
            {onRefresh && (
              <IconButton onClick={onRefresh} sx={{ color: 'white' }}>
                {loading ? <Loader loading size="md" /> : <Icon icon="el:refresh" width={20} />}
              </IconButton>
            )}
          </Stack>
          <Stack>
            {title_actions?.length ? (
              <>
                {title_actions.map((item, index) => (
                  <span style={{ paddingBottom: '10px' }} key={index}>
                    {item.item}
                  </span>
                ))}
              </>
            ) : (
              <></>
            )}
          </Stack>
        </Stack>
        {/*  */}
        <Box
          sx={{
            display: 'flex',
            rowGap: { xs: 2, md: 0 },
            justifyContent: !!breadcrumbs?.length || headerInfo ? 'space-between' : 'flex-end',
            flexDirection: { xs: 'column', md: 'row' },
            alignItems: { md: 'center', xs: 'flex-start' },
          }}
        >
          {headerInfo ? headerInfo : <></>}

          {/* breadcrumb */}
          <Mount hasContent={false} permission={!!breadcrumbs?.length}>
            <div role="presentation" style={{ margin: '5px' }}>
              <Breadcrumbs aria-label="breadcrumb">
                {breadcrumbs.map((item, index) => {
                  return (
                    <StyledBreadcrumb
                      key={index}
                      component={LinkRouter}
                      to={item.link}
                      label={item.label}
                      icon={item.icon ? <FontAwesomeIcon icon={item.icon} size="sm" /> : <></>}
                    />
                  );
                })}
              </Breadcrumbs>
            </div>
          </Mount>

          {/* filters, actions */}
          <Box
            sx={{
              columnGap: 2,
              display: 'flex',
              justifyContent: 'flex-end',
              width: { xs: '100%', md: 'auto' },
              flexDirection: { xs: 'column', md: 'row' },
              alignItems: { md: 'center', xs: 'flex-start' },
            }}
          >
            {pre_actions?.length ? (
              <>
                {pre_actions.map((item, index) => (
                  <span key={index}>{item.item}</span>
                ))}
                {!divider && <Divider />}
              </>
            ) : (
              <></>
            )}
            {!noSearch && <SearchInput searchMap={searchMap} setPage={setPage} />}

            <Mount hasContent={false} permission={!!filterConfig?.length}>
              <DynamicFilters filterConfig={filterConfig} searchMap={searchMap} setPage={setPage} />
            </Mount>
            {!title && <RefreshButton loading={loading} onClick={onRefresh} />}
            {actions?.length ? (
              <>
                <Divider />
                {actions.map((item, index) => (
                  <span key={index}>{item.item}</span>
                ))}
              </>
            ) : (
              <></>
            )}
          </Box>
        </Box>
      </StyledCard>

      {noStyle ? (
        children
      ) : (
        <StyledCard
          sx={{
            paddingTop: 0,
            paddingBottom: 0,
            ...tablecardstyle,
          }}
        >
          {children}
        </StyledCard>
      )}
    </Box>
  );
};

export default TableWrapper;
