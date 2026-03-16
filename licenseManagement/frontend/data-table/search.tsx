import React, { useEffect, useRef, useState } from 'react';
import { alpha, IconButton, InputBase, styled } from '@mui/material';
// import SearchIcon from '@mui/icons-material/Search';
import useDebounce from '../../../hooks/use-debounce';
import { useFilter } from '../../../contexts/filter-context';
import { Icon } from '@iconify/react';

export const Search = styled('div')(({ theme }) => ({
  position: 'relative',
  borderRadius: theme.shape.borderRadius,
  backgroundColor: alpha(theme.palette.common.white, 1),
  '&:hover': {
    backgroundColor: alpha(theme.palette.common.white, 1),
  },
  marginLeft: 0,
  width: '100%',
  [theme.breakpoints.up('sm')]: {
    marginLeft: theme.spacing(0),
    width: 'auto',
  },
}));

export const SearchIconWrapper = styled('div')(({ theme }) => ({
  padding: theme.spacing(0, 2),
  height: '100%',
  position: 'absolute',
  pointerEvents: 'none',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
}));

export const StyledInputBase = styled(InputBase)(({ theme }) => ({
  color: 'inherit',
  width: '100%',
  '& .MuiInputBase-input': {
    fontSize: 14,
    fontFamily: 'system-ui',
    padding: theme.spacing(1.2, 1, 1.2, 0),
    paddingLeft: `calc(1em + ${theme.spacing(4)})`,
    transition: theme.transitions.create('width'),
    [theme.breakpoints.up('sm')]: {
      width: '40ch',
      '&:focus': {
        width: '48ch',
      },
    },
  },
}));

interface SearchInputProps {
  searchMap: any;
  setPage: any;
}

export const SearchInput: React.FC<SearchInputProps> = ({ searchMap, setPage }) => {
  const params = new URLSearchParams(window.location.search);
  const queryObject = Object.fromEntries(params.entries());
  const [searchValue, setSearchValue] = useState('');
  const debouncedSearchValue = useDebounce(searchValue, 500);
  const { updateSearch, searchFilter } = useFilter();
  const hasCleared = useRef(false);

  useEffect(() => {
    if (debouncedSearchValue) {
      updateSearch(searchMap, debouncedSearchValue);
      if (setPage)
        setPage({
          pageIndex: 0,
          pageSize: 10,
        });
    }
    // if (queryObject.search && !searchValue) {
    //   updateSearch(searchMap, queryObject.search);
    // } 
    else if (searchFilter && !debouncedSearchValue) {
      //filter.hasOwnProperty('search')
      updateSearch(searchMap, null);
      if (setPage)
        setPage({
          pageIndex: 0,
          pageSize: 10,
        });
    }
  }, [debouncedSearchValue, queryObject.search]);

  useEffect(() => {
    if (!searchFilter[searchMap]) setSearchValue((prev) => '');
  }, [searchFilter[searchMap]]);
// console.log('searchFilter=',searchFilter)
  const clearURL = (event: any) => {
    window.history.replaceState({}, document.title, window.location.pathname);
    event.stopPropagation();
  };

  useEffect(() => {
    if (debouncedSearchValue && !hasCleared.current) {
      const event = window.event;
      clearURL(event);
      hasCleared.current = true;
    }
  }, [debouncedSearchValue]);

  return (
    <Search>
      <SearchIconWrapper>
        <Icon icon="icon-park:search" />
      </SearchIconWrapper>
      <StyledInputBase
        autoComplete="off"
        id="searchInputRef"
        value={searchValue}
        onChange={(e) => {
          setSearchValue(e.target.value);
        }}
        placeholder="Search in Table (ctrl+shift+F)"
        inputProps={{ 'aria-label': 'search' }}
        endAdornment={
          searchValue && (
            <IconButton
              onClick={(event) => {
                updateSearch(searchMap, null);
                window.history.replaceState({}, document.title, window.location.pathname);
                event.stopPropagation();
              }}
              sx={{
                width: '40px',
                height: '40px',
              }}
            >
              <Icon icon="mynaui:delete-solid" width={'23px'} height={'23px'} />
            </IconButton>
          )
        }
      />
    </Search>
  );
};
