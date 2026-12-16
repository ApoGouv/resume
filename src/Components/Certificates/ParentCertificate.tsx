import React, { useMemo } from 'react';
import useLocale from '@/Hooks/useLocale';
import useRenderDate from '@/Hooks/useRenderDate';
import { getDateFormatIntl, dateFormatOptions } from '@/Utils/dates';
import { printUrl } from '@/Utils/strings';
import { CertificateDetailsType } from '@/Components/Certificates/Certificates';

type ParentCertificateProps = {
  certificate: CertificateDetailsType;
};

function ParentCertificate({ certificate }: ParentCertificateProps) {
  const { appLocale } = useLocale();
  const renderDate = useRenderDate();

  // Memoize formatted dates to avoid recalculating on every render
  const issuedOn = useMemo(() => {
    return getDateFormatIntl(
      certificate.valid.from,
      certificate.valid.showCurrent
        ? dateFormatOptions.year
        : dateFormatOptions.monthYear,
      appLocale
    );
  }, [certificate.valid.from, certificate.valid.showCurrent, appLocale]);

  const currentDate = useMemo(() => {
    if (certificate.valid.showCurrent) {
      // The render date is an ISO date-only string, so it is formatted in UTC
      // and shows the same year in every time zone.
      return getDateFormatIntl(
        renderDate,
        dateFormatOptions.year,
        appLocale
      );
    }
    return null;
  }, [certificate.valid.showCurrent, renderDate, appLocale]);

  const linkUrl = useMemo(() => {
    return certificate.link ? printUrl(certificate.link) : null;
  }, [certificate.link]);

  return (
    <>
      <h3 className="certificate__name">{certificate.name}</h3>
      <div className="certificate__basic-info">
        <p className="certificate__issued-on">
          {issuedOn}
          {certificate.valid.showCurrent && currentDate && (
            <>
              {' - '}
              {currentDate}
            </>
          )}
        </p>
        <p className="certificate__info-separator"> | </p>
        <p className="certificate__org">{certificate.org}</p>
      </div>
      {certificate.link && certificate.showLink && (
        <div className="certificate__link">
          [
          <a href={certificate.link} target="_blank" rel="noopener noreferrer">
            &nbsp;{linkUrl}&nbsp;
          </a>
          ]
        </div>
      )}
    </>
  );
}

export default React.memo(ParentCertificate);
