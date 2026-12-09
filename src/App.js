import React, { useContext } from "react";
import CompleteDataContext from "./Context";

import MainAppPages from "./pageSwitchers/MainAppPages";
import AuthPages from "./pageSwitchers/AuthPages";
import AdminPages from "./pageSwitchers/AdminPages";
import { useSelector } from "react-redux";
import { useLocation } from "react-router-dom";
import WyreForAndroid from "./publicPages/WyreForAndroid";
import { ANDROID_PAGE_PATH } from "./config/androidApp";

function App() {
  const { userData, isUserAdmin, isAuthenticatedDataLoading } =
    useContext(CompleteDataContext);
  const uiSettings = useSelector((state) => state.setting.uiSettings);
  const { pathname } = useLocation();

  // Public pages: full width (no sidebar/header) and open whether or not the
  // visitor is signed in, so the link can be shared.
  if (pathname.replace(/\/+$/, "") === ANDROID_PAGE_PATH) {
    return <WyreForAndroid />;
  }

  return (
    <>
      {isUserAdmin ? (
        <>
          <AdminPages />
        </>
      ) : userData ? (
        <>
          <MainAppPages
            isLoading={isAuthenticatedDataLoading}
            uiSettings={uiSettings}
          />
        </>
      ) : (
        <AuthPages />
      )}
    </>
  );
}

export default App;
