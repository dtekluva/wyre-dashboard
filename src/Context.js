
import React, { useEffect, useState } from 'react';

import { useMediaQuery } from 'react-responsive';

import moment from 'moment';

import dataHttpServices from './services/devices';

import { jwtDecode } from 'jwt-decode';

// create context
const CompleteDataContext = React.createContext();

// create provider
const CompleteDataProvider = (props) => {
  /* -------------------------------------------------------------------
  /* Data Control ------------------------------------------------------
  --------------------------------------------------------------------*/
  const [deviceData, setDeviceData] = useState({});
  const [organization, setOrganization] = useState({});
  const [renderedDataObjects, setRenderedDataObjects] = useState({});
  // Note: the rendered data objects state exludes data for the whole organisation
  const [refinedRenderedData, setRefinedRenderedData] = useState({});
  const [checkedItems, setCheckedItems] = useState({});
  const [checkedBranches, setCheckedBranches] = useState({});
  const [checkedBranchId, setCheckedBranchId] = useState(null);
  const [checkedDevices, setCheckedDevices] = useState({});
  const [checkedDevicesId, setCheckedDevicesId] = useState([]);
  const [selectedDevices, setSelectedDevices] = useState([]);
  const [allCheckedOrSelectedDevice, setAllCheckedOrSelectedDevice] = useState([]);
  const [isAuthenticatedDataLoading, setIsAuthenticatedDataLoading] = useState(
    true
  );
  /*--------------------------------------------------------------------
 
  


  --------------------------------------------------------------------*/
  /* -------------------------------------------------------------------
  /* Nav and Sidebar Controls ------------------------------------------
  --------------------------------------------------------------------*/
  const [isNavOpen, setIsNavOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  /*--------------------------------------------------------------------


  

  --------------------------------------------------------------------*/
  /* -------------------------------------------------------------------
  /* Topbar Controls ---------------------------------------------------
  --------------------------------------------------------------------*/
  const [currentUrl, setCurrentUrl] = useState('/');
  const [powerQualityUnit, setPowerQualityUnit] = useState('Current (Amps)');
  // For main app-wide datetime-picker.
  // New requests fired when datetime range is changed.
  // Default: start of month → now (fresh each app load), so parameter
  // pages don't stick to a stale end date from an old session/HMR.
  const [userDateRange, setUserDateRange] = useState(() => [
    moment().startOf('month'),
    moment(),
  ]);
  const [selectedDateRange, setSelectedDateRange] = useState(() => [
    moment().startOf('month').format('DD-MM-YYYY HH:mm'),
    moment().format('DD-MM-YYYY HH:mm'),
  ]);
  const [parametersDataTimeInterval, setParametersDataTimeInterval] = useState(
    ''
  );
  /*--------------------------------------------------------------------

  

  --------------------------------------------------------------------*/
  /* -------------------------------------------------------------------
  /* Authentication ----------------------------------------------------
  --------------------------------------------------------------------*/
  const [isUserAdmin, setIsUserAdmin] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [userData, setUserData] = useState(undefined);
  const [token, setToken] = useState();
  const [userId, setUserId] = useState();
  const [branchId, setBranchId] = useState();
  /*--------------------------------------------------------------------


  

  --------------------------------------------------------------------*/
  /* -------------------------------------------------------------------
  /* Media Queries -----------------------------------------------------
  --------------------------------------------------------------------*/
  const isSmallScreen = useMediaQuery({ query: '(max-width: 544px)' });
  const isMediumScreen = useMediaQuery({ query: '(max-width: 768px)' });
  const isLargeScreen = useMediaQuery({ query: '(max-width: 1012px)' });
  const isXLargeScreen = useMediaQuery({ query: '(max-width: 1280px)' });
  const isLessThan1296 = useMediaQuery({ query: '(max-width: 1296px)' });
  /*--------------------------------------------------------------------


  

  --------------------------------------------------------------------*/
  /* -------------------------------------------------------------------
  /* Preloaded Form Data -----------------------------------------------
  --------------------------------------------------------------------*/
  const [preloadedUserFormData, setPreloadedUserFormData] = useState([]);
  /*--------------------------------------------------------------------


  

  --------------------------------------------------------------------*/
  // App shell no longer bootstraps from the giant /dashboard/<user_id>/ payload.
  // Screens fetch their own branch endpoints; sidebar uses side_bar_data.
  useEffect(() => {
    setIsAuthenticatedDataLoading(!userData);
    if (!userData) {
      setOrganization({});
      setRefinedRenderedData({});
      setDeviceData({});
      setAllCheckedOrSelectedDevice([]);
    }
  }, [userData]);
  /*--------------------------------------------------------------------

    
  

  --------------------------------------------------------------------*/
  // Authenticate user based on login details saved to localstorage
  useEffect(() => {
    const loggedUserJSON = window.localStorage.getItem('loggedWyreUser');
    if (loggedUserJSON) {
      try{
        const userToken = JSON.parse(loggedUserJSON);
        const user = jwtDecode(userToken.access);
        dataHttpServices.setUserId(user.id);
        // dataHttpServices.setBranchId(user.branch_id);
        dataHttpServices.setToken(userToken.access);
        setUserData(user);
        // setIsUserAdmin(userInfo.role_text === 'SUPERADMIN')
        // setIsUserAdmin(userInfo.role_text==='MANAGER')
        setToken(userToken.access);
        setUserId(user.id);
        setBranchId(user.branch_id);
      }catch(error){
        console.log('here is the error', error);
      }

    }
  }, []);
  // State for Schedule Email Modal
  const [emailModalData, setEmailModalData] = useState();
  const [isModalVisible, setIsModalVisible] = useState(false);


  const allDevices = []


  const [PasswordVisibility, setPasswordVisibility] = useState(false)

  const uiSettings = {
    appPrimaryColor: '#5c3592',
    
  }

  return (
    <CompleteDataContext.Provider
      value={{
        // Data Control
        uiSettings,
        deviceData: deviceData,
        organization: organization,
        refinedRenderedData: refinedRenderedData,
        renderedDataObjects: renderedDataObjects,
        setRenderedDataObjects: setRenderedDataObjects,
        checkedItems: checkedItems,
        setCheckedItems: setCheckedItems,
        checkedBranches: checkedBranches,
        checkedBranchId: checkedBranchId,
        selectedDevices: selectedDevices,
        setSelectedDevices: setSelectedDevices,
        setCheckedBranches: setCheckedBranches,
        setCheckedBranchId: setCheckedBranchId,
        checkedDevices: checkedDevices,
        checkedDevicesId: checkedDevicesId,
        setCheckedDevices: setCheckedDevices,
        setCheckedDevicesId: setCheckedDevicesId,
        numberOfCheckedItems: Object.keys(checkedItems).length,
        numberOfCheckedBranches: Object.keys(checkedBranches).length,
        isAuthenticatedDataLoading: isAuthenticatedDataLoading,
        allCheckedOrSelectedDevice: allCheckedOrSelectedDevice,

        // Nav and Sidebar Controls
        isNavOpen: isNavOpen,
        setIsNavOpen: setIsNavOpen,
        isSidebarOpen: isSidebarOpen,
        setIsSidebarOpen: setIsSidebarOpen,

        // Topbar Controls
        currentUrl: currentUrl,
        setCurrentUrl: setCurrentUrl,
        powerQualityUnit: powerQualityUnit,
        setPowerQualityUnit: setPowerQualityUnit,
        userDateRange: userDateRange,
        setUserDateRange: setUserDateRange,
        selectedDateRange: selectedDateRange,
        setSelectedDateRange: setSelectedDateRange,
        parametersDataTimeInterval: parametersDataTimeInterval,
        setParametersDataTimeInterval: setParametersDataTimeInterval,

        // Authentication
        isUserAdmin: isUserAdmin,
        setIsUserAdmin: setIsUserAdmin,
        username: username,
        setUsername: setUsername,
        password: password,
        setPassword: setPassword,
        userData: userData,
        setUserData: setUserData,
        token: token,
        setToken: setToken,
        userId: userId,
        branchId: branchId,
        setUserId: setUserId,
        setBranchId: setBranchId,

        // Media Queries
        useMediaQuery: useMediaQuery,
        isSmallScreen: isSmallScreen,
        isMediumScreen: isMediumScreen,
        isLargeScreen: isLargeScreen,
        isXLargeScreen: isXLargeScreen,
        isLessThan1296: isLessThan1296,

        //Schedule Email Modal
        emailModalData: emailModalData,
        setEmailModalData: setEmailModalData,
        isModalVisible: isModalVisible,
        setIsModalVisible: setIsModalVisible,

        // Preloaded Form Data
        preloadedUserFormData: preloadedUserFormData,
        setPreloadedUserFormData: setPreloadedUserFormData,

        // Password Toggle Visibility.
        PasswordVisibility: PasswordVisibility,
        setPasswordVisibility: setPasswordVisibility,


        allDevices: allDevices,
      }}
    >
      {props.children}
    </CompleteDataContext.Provider>
  );
};

// create consumer
const CompleteDataConsumer = CompleteDataContext.Consumer;

export { CompleteDataProvider, CompleteDataConsumer };
export default CompleteDataContext;
