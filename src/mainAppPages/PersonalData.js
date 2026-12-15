import React, { useEffect, useContext, useMemo } from 'react';
import { useSelector } from 'react-redux';
import { useLocation } from 'react-router-dom';
import CompleteDataContext from '../Context';
import { getUserProductAccess } from '../helpers/authHelper';

import BreadCrumb from '../components/BreadCrumb';

const breadCrumbRoutes = [
  { url: '/', name: 'Home', id: 1 },
  { url: '/personal-data', name: 'Personal Data', id: 2 },
];

const formatLabel = (value) => {
  if (value === true) return 'Yes';
  if (value === false) return 'No';
  if (value === null || value === undefined || value === '') return '—';
  return String(value);
};

function PersonalData() {
  const { userData, setCurrentUrl } = useContext(CompleteDataContext);
  const sideBarData = useSelector((state) => state.sideBar.sideBarData);
  const location = useLocation();
  const { hasEms, hasSolar } = getUserProductAccess(userData);

  useEffect(() => {
    setCurrentUrl(location.pathname);
  }, [location.pathname, setCurrentUrl]);

  const branchName = useMemo(() => {
    const branches = sideBarData?.branches;
    if (!Array.isArray(branches) || !userData?.branch_id) return null;

    const match = branches.find(
      (branch) =>
        String(branch.branch_id) === String(userData.branch_id) ||
        String(branch.id) === String(userData.branch_id)
    );

    return match?.name || null;
  }, [sideBarData, userData]);

  const organisationName = sideBarData?.name || userData?.client;
  const avatarImage = userData?.client_image || sideBarData?.image;
  const avatarSrc = avatarImage
    ? `https://backend.wyreng.com${avatarImage}`
    : '/wyreLogo.png';

  const accountFields = [
    { label: 'Username', value: userData?.username },
    { label: 'Email', value: userData?.email },
    { label: 'Role', value: userData?.role_text },
    { label: 'EMS', value: hasEms },
    { label: 'Solar', value: hasSolar },
  ];

  const organisationFields = [
    { label: 'Organisation', value: organisationName },
    { label: 'Client', value: userData?.client },
    { label: 'Client Type', value: userData?.client_type },
    { label: 'Branch', value: branchName },
    { label: 'About', value: userData?.details },
  ];

  return (
    <>
      <div className="breadcrumb-and-print-buttons">
        <BreadCrumb routesArray={breadCrumbRoutes} />
      </div>

      <div className="personal-data-content-wrapper">
        <h1 className="center-main-heading">Personal Data</h1>

        <div className="personal-data-profile">
          <img
            className="personal-data-avatar"
            src={avatarSrc}
            alt={
              organisationName
                ? `Avatar for ${organisationName}`
                : 'Organisation avatar'
            }
          />
          <div className="personal-data-profile-text">
            <p className="personal-data-profile-name">
              {formatLabel(userData?.username)}
            </p>
            <p className="personal-data-profile-org">
              {formatLabel(organisationName)}
            </p>
          </div>
        </div>

        <section className="personal-data-section">
          <h2 className="personal-data-section-heading">Account</h2>
          <div className="personal-data-fields">
            {accountFields.map(({ label, value }) => (
              <div className="personal-data-field" key={label}>
                <span className="personal-data-field-label">{label}</span>
                <span className="personal-data-field-value">
                  {formatLabel(value)}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="personal-data-section">
          <h2 className="personal-data-section-heading">Organisation</h2>
          <div className="personal-data-fields">
            {organisationFields.map(({ label, value }) => (
              <div className="personal-data-field" key={label}>
                <span className="personal-data-field-label">{label}</span>
                <span className="personal-data-field-value">
                  {formatLabel(value)}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}

export default PersonalData;
