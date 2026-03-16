import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useHistory, useLocation } from 'react-router';

// Define types for the filter context state
interface FilterState {
  [key: string]: {
    [key: string]: string | null;
  };
}

interface SearchFilterState {
  [key: string]: string | null;
}

interface FilterContextType {
  filter: FilterState;
  updateFilter: (name: string, value: string) => void;
  resetFilter: (searchMap: string) => void;
  queryString: any;
  removeFilter: (key: string) => void;
  updateSearch: (searchMap: string, value: string | null) => void;
  searchFilter: SearchFilterState;
}

// Create the context with a default value
const FilterContext = createContext<FilterContextType | undefined>(undefined);

interface FilterProviderProps {
  children: ReactNode;
  searchMap?: string;
  isQuery?: boolean;
}
interface LocationState {
  filterValue?: string;
}

export const FilterProvider: React.FC<FilterProviderProps> = ({
  children,
  searchMap = '',
  isQuery = true,
}) => {
  const [filter, setFilter] = useState<FilterState>({});
  const [searchFilter, setSearchFilter] = useState<SearchFilterState>({});
  const [queryString, setQueryString] = useState<any>('');


  const locationData = useLocation<LocationState>();
  const history = useHistory();

  const updateFilter = (name: string, value: string) => {
console.log(name," NAME")
    console.log("VALUE",value);

    setFilter((prevQuery) => ({
      [searchMap]: {
        ...prevQuery[searchMap],
        [name]: value,
      },
    }));
  };

  const updateSearch = (searchMap: string, value: string | null) => {
    console.log("VAGGG: ",value)  
    console.log(searchMap, " SEARCHHCHH")
    setSearchFilter((prev) => {
      const newSearch = { ...prev, [searchMap]: value };
      console.log("NEWSEARCH",newSearch)
      return newSearch;
    });
  };

  const resetFilter = (searchMap: string) => {
    console.log("RESET")
    setFilter({});
    updateSearch(searchMap, '');
    setQueryString('');
  };
  console.log("FILTER" , filter)

  const removeFilter = (key: string) => {
    setFilter((prevFilter) => {
      if (Object.keys(prevFilter).length) {
        const newFilter = { ...prevFilter };
        delete newFilter[searchMap][key];
        return newFilter;
      }
      return {};
    });
    if (locationData?.state?.filterValue) {
      history.replace({ pathname: locationData?.pathname });
    }
  };

  const generateQueryString = (filter: FilterState) => {
    if (filter && Object.keys(filter).length && Object.keys(filter[searchMap]).length) {
      const filterEntries = Object.entries(filter[searchMap]);
      const queryString = filterEntries
        .filter(([key, value]) => key && value)
        .map(([key, value]) => {
          return `${key}=${value}`;
        })
        .join(';');
      return !queryString ? '' : `;${queryString}`;
    }
    return '';
  };

  const generateQueryEntries = (filter: FilterState) => {
    if (Object.keys(filter).length && Object.keys(filter[searchMap]).length) {
      const filterEntries = Object.entries(filter[searchMap]);
      const filterObj = filterEntries
        .filter(([key, value]) => key && value)
        .map(([key, value]) => {
          return { [key]: value };
        });
      return !filterObj ? '' : filterObj;
    }
    return '';
  };

  useEffect(() => {
    if (isQuery && searchMap) {
      const qs = generateQueryString(filter);
      setQueryString(qs);
    } else if (!isQuery && searchMap) {
      const qs = generateQueryEntries(filter);
      setQueryString(qs);
    }
    return () => {};
  }, [filter, isQuery, searchMap]);

  return (
    <FilterContext.Provider
      value={{
        filter,
        updateFilter,
        resetFilter,
        queryString,
        removeFilter,
        updateSearch,
        searchFilter,
      }}
    >
      {children}
    </FilterContext.Provider>
  );
};

export const useFilter = (): FilterContextType => {
  const context = useContext(FilterContext);
  if (!context) {
    throw new Error('useFilter must be used within a FilterProvider');
  }
  return context;
};
