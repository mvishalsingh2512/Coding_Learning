import React, { useCallback, useState } from 'react';
import { TextField, MenuItem, FormControl, Box } from '@mui/material';
import { useFilter } from '../../../contexts/filter-context.tsx';
import { Icon } from '@iconify/react';
import Autocomplete from '@mui/material/Autocomplete';

interface FilterItem {
  type: string;
  label: string;
  name: string;
options?: string[] | { label: string; value: string }[];
}

interface DynamicFiltersProps {
  filterConfig: FilterItem[];
  searchMap: string;
  setPage?: any;
}

const DynamicFilters: React.FC<DynamicFiltersProps> = ({ filterConfig, searchMap, setPage }) => {
  const { filter, updateFilter, removeFilter } = useFilter();

  interface RenderFilterInputProps {
    type: string;
    label: string;
    name: string;
    options?: string[];
  }
  const resetPagination = () => {
    if (setPage)
      setPage({
        pageIndex: 0,
        pageSize: 10,
      });
  };
  const renderFilterInput = (filterItem: RenderFilterInputProps): JSX.Element | null => {
    const { type, label, name, options } = filterItem;
    const val: string = filter[searchMap] && filter[searchMap][name] ? filter[searchMap][name] : '';

    switch (type) {
      case 'text':
        return (
          <TextField
            fullWidth
            key={name}
            name={name}
            label={label}
            margin="normal"
            value={val}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
              updateFilter(name, e.target.value);
              resetPagination();
            }}
          />
        );

      case 'select2':
        return (
          <FormControl fullWidth margin="normal" key={name}>
            <TextField
              select
              size="small"
              name={name}
              variant="filled"
              value={(filter && filter[name]) || 'select'}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                updateFilter(name, e.target.value);
                resetPagination();
              }}
            >
              <MenuItem value="select">Select</MenuItem>
              {options?.map((option, index) => (
                <MenuItem dense key={index} value={option}>
                  {option}
                </MenuItem>
              ))}
            </TextField>
          </FormControl>
        );

      case 'select':
        return (
          <SelectableInputPopover
            key={name}
            name={name}
            label={label}
            options={options || []}
            onRemoveFilter={() => {
              removeFilter(name);
              resetPagination();
            }}
            iValue={val}
            onValueChange={(val: string) => {
              updateFilter(name, val);
              resetPagination();
            }}
          />
        );

      case 'date':
        return (
          <TextField
            key={name}
            label={label}
            name={name}
            type="date"
            value={filter[name] || ''}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
              updateFilter(name, e.target.value);
              resetPagination();
            }}
            fullWidth
            margin="normal"
            InputLabelProps={{
              shrink: true,
            }}
          />
        );

      default:
        return null;
    }
  };

  const filterMap = useCallback(() => {
    return filterConfig.map((filter) => renderFilterInput(filter));
  }, [filter, filterConfig]);

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        flexDirection: { xs: 'column', md: 'row' },
        columnGap: 2,
      }}
    >
      {filterMap()}
    </Box>
  );
};

export default DynamicFilters;

interface SelectableInputPopoverProps {
  options: string[];
  name: string;
  label: string;
  iValue: string;
  onValueChange: (value: string) => void;
  onRemoveFilter: () => void;
}

const SelectableInputPopover: React.FC<SelectableInputPopoverProps> = ({
  options,
  name,
  label,
  iValue,
  onValueChange,
  onRemoveFilter,
}) => {
  const [inputValue, setInputValue] = useState<string | null>(null);
  const [autoSearchValue, setAutoSearchValue] = useState<any>('');
  const handleInputChange = (event: React.ChangeEvent<{}>, newInputValue: string | null) => {
    const val = newInputValue === 'undefined' ? '' : newInputValue;
    if (inputValue && !val) {
      onRemoveFilter();
    }
    setInputValue(val);
    // if (onValueChange) onValueChange(newInputValue || '');
  };
  const selectedOption = options.find((opt) => opt.value === iValue) || null;
  return (
    <Autocomplete
      fullWidth
      options={options}
      value={autoSearchValue || selectedOption}
      inputValue={inputValue ?? selectedOption?.label ?? ''}
      onInputChange={handleInputChange}
      getOptionLabel={(option: any) => option.label ?? ''}
      // isOptionEqualToValue={(option, value)=>{
      //   console.log(`option`,option)
      //   console.log(`value`,value)
      // }}
      onChange={(event, newValue) => {
        setAutoSearchValue(newValue);
        if (onValueChange) onValueChange(newValue.value || '');
      }}
      clearIcon={<Icon icon="lsicon:clear-filled" onClick={onRemoveFilter} />}
      renderInput={(params) => (
        <FormControl sx={{ width: 200 }}>
          <TextField
            {...params}
            size="small"
            label={label}
            variant="outlined"
            fullWidth
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 2,

                '& fieldset': {
                  borderColor: '#d0d5dd', // default
                },

                '&:hover fieldset': {
                  borderColor: '#1976d2', // hover
                },

                '&.Mui-focused fieldset': {
                  borderColor: '#1976d2', // focus
                  borderWidth: 2,
                },
              },
            }}
          />
        </FormControl>
      )}
      sx={autocompleteStyle}
    />
  );
};
const autocompleteStyle = {
  '&.MuiAutocomplete-root .MuiOutlinedInput-root': {
    p: 1,
    border: 'none',
    fontSize: '14px',
    background: '#fff',
    fontFamily: 'system-ui',
  },
  '&.MuiAutocomplete-root .MuiInputLabel-root.MuiInputLabel-shrink': {
    color: '#000',
    background: '#fff',
    padding: '0px 2px 0px 2px',
  },
};
