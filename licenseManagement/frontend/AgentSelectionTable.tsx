import { EuiBasicTable, EuiTableSelectionType, EuiTableSortingType } from '@elastic/eui';
import { Icon } from '@iconify/react';
import {
  Autocomplete,
  Badge,
  Button,
  Checkbox,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { getplatformicon } from '../../utils/commons';
import axios from 'axios';
import { useSelectedAgents } from '../../contexts/selected-agents';
import { Search, SearchIconWrapper, StyledInputBase } from './data-table/search';
import Mount from '../../hocs/Mount';
import DynamicFilters from './data-table/dynamic-filters';

const AgentSelectionTable = () => {
  const {selectedAgents, setSelectedAgents } = useSelectedAgents();
  const [selectedItems, setSelectedItems] = useState<any[]>(selectedAgents.map((item) => item.id));
  const [data, setData] = useState<any[]>([]);
  const [totalItemCount, setTotalItemCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [tableKey, setTableKey] = useState(0);
  const [selectAll, setSelectAll] = useState(false);
  const [search, setSearch] = useState('');
  const [searchField, setSearchField] = useState('');
  const [filterField, setFilterField] = useState('');
  const [idList,setIdList]=useState([])
  const [filter, setFilter] = useState('id!=000');
  const [sortby, setSortby] = useState('+status');
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: 5,
  });
  const [filterValues, setFilterValues] = useState([]);
  const [filterOptions, setFilterOptions] = useState([
    { id: '1', label: 'status' },
    { id: '2', label: 'group' },
    { id: '3', label: 'name' },
    { id: '4', label: 'id' },
  ]);
  useEffect(() => {
    setSelectedAgents(selectedItems.map((id) => ({ id })));
  }, [selectedItems]);
  
  const onTableChange = ({
    page,
    sort,
  }: {
    page: { index: number; size: number };
    sort: { field: string; direction: string };
  }) => {
    // Handle pagination
    setPagination({
      pageIndex: page.index,
      pageSize: page.size,
    });

    if (sort) {
      const { field, direction } = sort;
      const newSortby = direction === 'asc' ? `+${field}` : `-${field}`;
      setSortby(newSortby);
    }
  };
  const selectAllCheckBox = () => {
    if (selectedItems.length === data.length) {
      setSelectedItems([]);
    } else {
      fetchIds()
      // setSelectedItems(data.map((item) => item.id));
    }
  };

  const columns = useMemo(
    () => [
      {
        field: 'id',
        name: "",
        render: (rowID: any, item: any) => (
          <Checkbox
            onChange={() => toggleSelection(item)}
            checked={selectedItems.includes(item.id)}
          />
        ),
      },
      {
        field: 'id',
        name: 'Agent Id',
        sortable: true,
      },
      {
        field: 'name',
        name: 'Agent Name',
        sortable: true,
      },
      {
        field: 'group',
        name: 'Group',
      },
      {
        field: 'os_name',
        name: 'OS',
        render: (value: any, record: any) => (
          <Stack>
            <Stack flexDirection="row" alignItems="center" gap={1}>
              <Icon icon={getplatformicon(record?.os?.platform)} width="16px" />
              <Typography>{record?.os?.name || 'NA'}</Typography>
            </Stack>
            <Typography variant="caption">(version: {record?.os?.version || 'NA'})</Typography>
          </Stack>
        ),
      },
      {
        field: 'status',
        name: 'Status',
        sortable: true,
        render: (value: any) => (
          <Badge color={value === 'active' ? 'success' : 'error'} variant="dot">
            <Button
              size="small"
              variant="outlined"
              color={value === 'active' ? 'success' : 'error'}
            >
              {value}
            </Button>
          </Badge>
        ),
      },
    ],
    [selectedItems, data]
  );

  useEffect(() => {
    fetchData();
  }, [pagination, sortby, search,filter]);

  // {
  //   "search": "active",
  //   "q": "id!=000;group=default;(id=069)",
  //   "offset": 0,
  //   "limit": 10,
  //   "sort": "+name"
  // }
  // status,group,name,id

  //   {
  //     "method": "GET",
  //     "path": "/agents/stats/distinct",
  //     "body": {
  //         "params": {
  //             "q": "id!=000",
  //             "fields": "name",
  //             "limit": 30,
  //             "search": "adi"
  //         }
  //     },
  //     "id": "default"
  // }
  useEffect(() => {
    if (filterField !== '') {
      fetchFilters();
    }
  }, [filterField]);

  const fetchIds = async () => {
    try {
      const payload = {
        method: 'GET',
        path: '/agents/stats/distinct',
        body: {
          params: {
            q: filter,
            fields: "id",
          },
        },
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
      // const { affected_items, total_affected_items } = response.data;
      const filterdata = response.data.affected_items;
      let uniqueIds = [];
      if ("id" in data[0]) {
        uniqueIds = [...new Set(filterdata.map((item) => item["id"]))];
      }

      setSelectedItems(uniqueIds);
      // setSelectedValue(""); // Reset selection
      // setFilterValues(response.data.affected_items);
    } catch (e) {
      console.error('Error fetching data:', e);
    }
  };
  const fetchFilters = async () => {
    try {
      const payload = {
        method: 'GET',
        path: '/agents/stats/distinct',
        body: {
          params: {
            q: 'id!=000',
            fields: filterField,
            // limit: 30,
            search: searchField,
          },
        },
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
      // const { affected_items, total_affected_items } = response.data;
      const filterdata = response.data.affected_items;
      let uniqueValues = [];
      if (filterField in data[0]) {
        uniqueValues = [...new Set(filterdata.map((item) => item[filterField]))];
      }

      setFilterValues(uniqueValues);
      // setSelectedValue(""); // Reset selection
      // setFilterValues(response.data.affected_items);
    } catch (e) {
      console.error('Error fetching data:', e);
    }
  };
  const handleFiltervalue = (newValue: any) => {
    if(newValue==null){
      setFilter('id!=000')
      return;
    }
    // setFilter((prevFilter) => `${prevFilter};${filterField}=${newValue}`);
    setFilter(`id!=000;${filterField}=${newValue}`)

  };
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const { pageIndex, pageSize } = pagination;
      const offset = pageIndex * pageSize;
      const limit = pageSize;
      const payload = {
        method: 'GET',
        path: `/agents?limit=3000.`,
        body: {
          params: {
            offset,
            limit,
            sort: sortby,
            q: filter,
            search: search,
          },
        },
        id: 'default',
      };
      const url = window.location.origin + '/api/request';
      const options = {
        method: 'POST',
        headers: { 'osd-xsrf': 'kibana', 'content-type': 'application/json' },
        url: url,
        data: payload,
      };

      const { data: responseData } = await axios(options);
      const { affected_items, total_affected_items } = responseData.data;

      setData(affected_items);
      setTotalItemCount(total_affected_items);
      setLoading(false);
    } catch (e) {
      setData([]);
      setTotalItemCount(0);
      setLoading(false);
      console.error('Error fetching data:', e);
    }
  }, [pagination, search, filter]);

  const onSelectionChange = (selectedItems: any[]) => {
    setSelectedItems(selectedItems);
    setSelectedAgents(selectedItems.map(({ id, name }) => ({ id, name })));
  };

  // const toggleSelection = (item: { id: any }) => {
  //   let id = item.id;
  //   console.log(item,'selected')
  //   if (selectedItems.includes(id)) {
  //     setSelectedItems(selectedItems.filter((row) => row !== id));
  //     setSelectAll(false);
  //   } else {
  //     setSelectedItems([...selectedItems, id]);
  //     if (selectedItems.length + 1 === data.length) {
  //       setSelectAll(true);
  //     }
  //   }
  //   setSelectedAgents(selectedItems.map(({ id, name }) => ({ id, name })));
  // };
  const toggleSelection = (item: { id: any; name: any }) => {
    setSelectedItems((prevSelected) => {
      const isSelected = prevSelected.includes(item.id);
      const newSelection = isSelected
        ? prevSelected.filter((id) => id !== item.id)
        : [...prevSelected, item.id];

      return newSelection;
    });
  };

  const sorting: EuiTableSortingType<any> = {
    sort: {
      field: sortby.slice(1),
      direction: sortby[0] === '+' ? 'asc' : 'desc',
    },
  };

  const handleClear = () => {
    setSearch('');
    setTableKey((prev) => prev + 1);
    setFilterField("")
    setFilter('id!=000')
    setSelectedItems([]);
    setSelectedAgents([]);
  };
 
  const handleSearch = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setSearch(e.target.value);
  };
  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          gap: '1vw',
          background: 'rgb(26, 117, 159)',
          padding: '1vw',
        }}
      >

{/* <Mount hasContent={false} >
              <DynamicFilters filterConfig={[]} searchMap={''}  />
            </Mount> */}

        <Search>
          <SearchIconWrapper>
            <Icon icon="icon-park:search" />
          </SearchIconWrapper>
          <StyledInputBase
            autoComplete="off"
            id="searchInputRef"
            value={search}
            onChange={(e) => {
              handleSearch(e);
            }}
            placeholder="Search(ctrl+shift+F)"
            inputProps={{ 'aria-label': 'search' }}
            // endAdornment={
            //   search && (
            //     <IconButton
            //       onClick={() => {
            //         setSearch("");
            //       }}
            //       sx={{
            //         width: '40px',
            //         height: '40px',
            //       }}
            //     >
            //       <Icon icon="mynaui:delete-solid" width={'23px'} height={'23px'} />
            //     </IconButton>
            //   )
            // }
          />
         
  

        </Search>
        <div style={{ display: 'flex', gap: '1vw' }}>
          <Autocomplete
            options={filterOptions}
            getOptionLabel={(option) => option.label}
            onChange={(event, newValue) => setFilterField(newValue ? newValue.label : '')}
            renderInput={(params) => <TextField {...params} label="Filter" size="small" InputLabelProps={{ sx: { bgcolor: 'white', px: 0.5 } }} />}
            sx={{ width: '10vw', bgcolor: 'white' }} // Consistent width
          />

          {filterValues.length > 0 && filterField && (
            <Autocomplete
              options={filterValues}
              onChange={(event, newValue) => handleFiltervalue(newValue)}
              renderInput={(params) => <TextField {...params} label="Select" size="small" InputLabelProps={{ sx: { bgcolor: 'white', px: 0.5 } }} />}
              sx={{
                minWidth: '15vw', // Minimum width
                width: filterValues.reduce((max, item) => Math.max(max, item.length * 8), 150) + 'px', // Dynamic width based on longest option
                bgcolor: 'white',
              }}
            />
          )}
        </div>
        <Button onClick={handleClear} color="error" variant="contained">
          Clear
        </Button>
        <Button
          onClick={selectAllCheckBox}
          variant="contained"
          style={{ background: 'rgb(0, 48, 73)' }}
        >
          Select All
        </Button>
      </div>
      <EuiBasicTable
        key={tableKey}
        tableCaption="Agent Inventory"
        items={data}
        itemId="id"
        columns={columns}
        pagination={{
          pageIndex: pagination.pageIndex,
          pageSize: pagination.pageSize,
          totalItemCount: totalItemCount,
          pageSizeOptions: [5, 10, 20, 50],
        }}
        onChange={onTableChange}
        loading={loading}
        // selection={selection}
        sorting={sorting}
      />
    </div>
  );
};

export default AgentSelectionTable;
