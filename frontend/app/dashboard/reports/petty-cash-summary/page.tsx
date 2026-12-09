
"use client";

import { useMemo, useState } from "react";
import Sidebar from "../../../components/Sidebar";
import {
  FileSpreadsheet,
  Printer,
  RefreshCw,
  CalendarDays,
  Search,
} from "lucide-react";

type PettyCashAccount = {
  id: string;
  name: string;
  holder: string;
  ref: string;
  float: number;
  cash: number;
  vouchers: number;
  ious: number;
  reimbursement: number;
};

const accounts: PettyCashAccount[] = [
  {
    id: "1",
    name: "IT",
    holder: "Devika",
    ref: "PCS/00188",
    float: 80000,
    cash: 16156,
    vouchers: 32006,
    ious: 0,
    reimbursement: 31838,
  },
  {
    id: "2",
    name: "Administration",
    holder: "Kasun Fernando",
    ref: "PCS/00189",
    float: 100000,
    cash: 25000,
    vouchers: 45000,
    ious: 5000,
    reimbursement: 25000,
  },
  {
    id: "3",
    name: "Finance",
    holder: "Amaya Perera",
    ref: "PCS/00190",
    float: 50000,
    cash: 12000,
    vouchers: 18000,
    ious: 2000,
    reimbursement: 18000,
  },
];

const money = (amount: number) =>
  `Rs.${amount.toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function PettyCashSummaryPage() {
  const [accountId, setAccountId] = useState("1");
  const [reportDate, setReportDate] = useState("2026-11-02");
  const [search, setSearch] = useState("");
  const [generated, setGenerated] = useState(true);

  const account = useMemo(
    () => accounts.find((item) => item.id === accountId) ?? accounts[0],
    [accountId]
  );

  const totalFloat = account.float;
  const totalCash = account.cash;
  const pendingVouchers = account.vouchers;
  const totalIOUs = account.ious;
  const pendingReimbursement = account.reimbursement;

  const totalToBeReimbursed = pendingReimbursement;

  const reimbursementPercentage =
    totalFloat > 0
      ? (totalToBeReimbursed / totalFloat) * 100
      : 0;

  const rows = [
    {
      label: "TOTAL FLOAT",
      value: money(totalFloat),
    },
    {
      label: "AMOUNT TO BE REIMBURSED",
      value: money(0),
    },
    {
      label: "TOTAL CASH IN HAND",
      value: money(totalCash),
      highlight: true,
    },
    {
      label: "PENDING VOUCHERS",
      value: money(pendingVouchers),
    },
    {
      label: "TOTAL IOU'S",
      value: money(totalIOUs),
      red: true,
    },
    {
      label: "PENDING REIMBURSEMENT",
      value: money(pendingReimbursement),
    },
  ];

  const filteredAccounts = accounts.filter((item) =>
    `${item.name} ${item.holder} ${item.ref}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const generateReport = () => {
    setGenerated(true);
    setSearch("");
  };

  const exportCsv = () => {
    const csvRows = [
      ["BELLVANTAGE (PVT) LIMITED"],
      ["PETTY CASH SUMMARY REPORT"],
      [],
      ["Date", reportDate],
      ["NAME OF THE SECTION / BUSINESS OFFICE", account.name],
      ["NAME OF THE FUND HOLDER", account.holder],
      ["Ref No", account.ref],
      [],
      ...rows.map((row) => [row.label, row.value]),
      [],
      [
        "TOTAL AMOUNT TO BE REIMBURSED",
        money(totalToBeReimbursed),
      ],
      [
        "% OF REIMBURSEMENT",
        `${reimbursementPercentage.toFixed(4)}%`,
      ],
    ];

    const csv = csvRows
      .map((row) =>
        row
          .map((cell) =>
            `"${String(cell ?? "").replace(/"/g, '""')}"`
          )
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `petty-cash-summary-${account.ref.replaceAll("/", "-")}.csv`;
    link.click();

    URL.revokeObjectURL(url);
  };

  const printReport = () => {
    window.print();
  };

  return (
    <div className="admin-layout">
      <Sidebar activePage="Petty Cash Summary Report" />

      <div className="admin-main">
        <header className="admin-topbar">
          <div>
            <h2>Petty Cash Summary Report</h2>
            <p>Petty cash balances and reimbursement summary</p>
          </div>

          <div className="topbar-user">
            <div className="user-avatar">FU</div>
            <div>
              <strong>Financial User</strong>
              <span>Finance Department</span>
            </div>
          </div>
        </header>

        <main className="dashboard-content">
          <div className="page-heading">
            <div>
              <h1>Petty Cash Summary Report</h1>
              <p>
                Generate and export petty cash summary reports.
              </p>
            </div>
          </div>

          <section className="filter-card">
            <div className="filter-title">
              <Search size={18} />
              <h3>Report Filters</h3>
            </div>

            <div className="filter-grid">
              <div className="field">
                <label>Search Account / Fund Holder</label>

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search department or fund holder"
                />

                {search && (
                  <div className="search-results">
                    {filteredAccounts.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setAccountId(item.id);
                          setSearch("");
                          setGenerated(false);
                        }}
                      >
                        <strong>{item.name}</strong>
                        <span>
                          {item.holder} · {item.ref}
                        </span>
                      </button>
                    ))}

                    {filteredAccounts.length === 0 && (
                      <p>No accounts found.</p>
                    )}
                  </div>
                )}
              </div>

              <div className="field">
                <label>Petty Cash Account</label>

                <select
                  value={accountId}
                  onChange={(e) => {
                    setAccountId(e.target.value);
                    setGenerated(false);
                  }}
                >
                  {accounts.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} - {item.holder}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label>Report Date</label>

                <div className="date-input">
                  <CalendarDays size={16} />

                  <input
                    type="date"
                    value={reportDate}
                    onChange={(e) => {
                      setReportDate(e.target.value);
                      setGenerated(false);
                    }}
                  />
                </div>
              </div>

              <button
                className="generate-btn"
                onClick={generateReport}
              >
                <RefreshCw size={16} />
                Generate Report
              </button>
            </div>
          </section>

          {generated && (
            <>
              <div className="report-toolbar">
                <span>
                  Report generated for <strong>{account.name}</strong>
                </span>

                <div>
                  <button
                    onClick={exportCsv}
                    className="excel-btn"
                  >
                    <FileSpreadsheet size={16} />
                    Export CSV
                  </button>

                  <button
                    onClick={printReport}
                    className="print-btn"
                  >
                    <Printer size={16} />
                    Print / PDF
                  </button>
                </div>
              </div>

              <section
                className="report-paper"
                id="print-report"
              >
                <div className="report-company">
                  <h2>BELLVANTAGE (PVT) LIMITED</h2>
                  <h3>PETTY CASH SUMMARY REPORT</h3>
                </div>

                <div className="report-date">
                  <strong>Date:</strong>

                  <strong>
                    {new Date(
                      `${reportDate}T00:00:00`
                    ).toLocaleDateString("en-GB", {
                      day: "2-digit",
                      month: "short",
                      year: "2-digit",
                    })}
                  </strong>
                </div>

                <div className="report-information">
                  <p>
                    NAME OF THE SECTION / BUSINESS OFFICE:{" "}
                    <strong>{account.name}</strong>
                  </p>

                  <div className="holder-row">
                    <span>NAME OF THE FUND HOLDER:</span>

                    <strong>{account.holder}</strong>

                    <span className="reference">
                      Ref No: {account.ref}__
                    </span>
                  </div>
                </div>

                <div className="report-values">
                  {rows.map((row) => (
                    <div
                      key={row.label}
                      className={`report-row ${
                        row.highlight ? "highlight" : ""
                      }`}
                    >
                      <span>{row.label}</span>

                      <strong className={row.red ? "red-value" : ""}>
                        {row.value}
                      </strong>
                    </div>
                  ))}
                </div>

                <div className="report-footer">
                  <div>
                    <strong>
                      TOTAL AMOUNT TO BE REIMBURSED:
                    </strong>

                    <strong>{money(totalToBeReimbursed)}</strong>
                  </div>

                  <div>
                    <strong>% OF REIMBURSEMENT</strong>

                    <strong>
                      {reimbursementPercentage.toFixed(4)}%
                    </strong>
                  </div>
                </div>

                <div className="signature-area">
                  <div>
                    <span>Prepared By</span>
                    <p>________________________</p>
                  </div>

                  <div>
                    <span>Checked By</span>
                    <p>________________________</p>
                  </div>

                  <div>
                    <span>Approved By</span>
                    <p>________________________</p>
                  </div>
                </div>
              </section>
            </>
          )}
        </main>
      </div>

      <style jsx global>{`
        .admin-layout {
          display: flex;
          min-height: 100vh;
          background: #f5f8fa;
        }

        .admin-main {
          flex: 1;
          min-width: 0;
        }

        .admin-topbar {
          height: 76px;
          background: white;
          border-bottom: 1px solid #e8eef0;
          padding: 0 30px;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .admin-topbar h2 {
          font-size: 17px;
          margin: 0;
          color: #173b40;
        }

        .admin-topbar p {
          margin: 4px 0 0;
          color: #84969a;
          font-size: 12px;
        }

        .topbar-user {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .user-avatar {
          width: 38px;
          height: 38px;
          border-radius: 50%;
          background: #e1f3f0;
          color: #087d7c;
          display: grid;
          place-items: center;
          font-weight: 700;
          font-size: 13px;
        }

        .topbar-user strong,
        .topbar-user span {
          display: block;
        }

        .topbar-user strong {
          font-size: 13px;
          color: #26464a;
        }

        .topbar-user span {
          font-size: 11px;
          color: #8a999d;
          margin-top: 3px;
        }

        .dashboard-content {
          padding: 28px 30px;
          max-width: 1500px;
          margin: auto;
        }

        .page-heading {
          margin-bottom: 22px;
        }

        .page-heading h1 {
          font-size: 23px;
          color: #183e43;
          margin: 0;
        }

        .page-heading p {
          color: #819296;
          font-size: 13px;
          margin: 7px 0 0;
        }

        .filter-card {
          background: white;
          border: 1px solid #e8eeee;
          border-radius: 11px;
          padding: 20px;
          margin-bottom: 22px;
        }

        .filter-title {
          display: flex;
          align-items: center;
          gap: 9px;
          color: #087d7c;
          margin-bottom: 17px;
        }

        .filter-title h3 {
          color: #24464a;
          font-size: 14px;
          margin: 0;
        }

        .filter-grid {
          display: grid;
          grid-template-columns: 1.2fr 1.2fr 1fr auto;
          gap: 14px;
          align-items: end;
        }

        .field {
          position: relative;
          display: flex;
          flex-direction: column;
          gap: 7px;
        }

        .field label {
          font-size: 11px;
          color: #62777a;
          font-weight: 600;
        }

        .field input,
        .field select {
          height: 40px;
          border: 1px solid #dfe8e9;
          border-radius: 7px;
          padding: 0 11px;
          font-size: 12px;
          outline: none;
          background: white;
          color: #365357;
          width: 100%;
        }

        .field input:focus,
        .field select:focus {
          border-color: #249e94;
        }

        .date-input {
          display: flex;
          align-items: center;
          gap: 7px;
          border: 1px solid #dfe8e9;
          border-radius: 7px;
          padding: 0 10px;
          color: #829497;
        }

        .date-input input {
          border: 0;
          padding: 0;
        }

        .generate-btn,
        .excel-btn,
        .print-btn {
          height: 40px;
          border: 0;
          border-radius: 7px;
          padding: 0 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
          white-space: nowrap;
        }

        .generate-btn,
        .print-btn {
          background: #087d7c;
          color: white;
        }

        .search-results {
          position: absolute;
          z-index: 5;
          top: 67px;
          left: 0;
          right: 0;
          background: white;
          border: 1px solid #dfe8e9;
          border-radius: 7px;
          box-shadow: 0 8px 20px #173b4015;
          overflow: hidden;
        }

        .search-results button {
          display: flex;
          flex-direction: column;
          gap: 4px;
          width: 100%;
          text-align: left;
          padding: 10px;
          border: 0;
          background: white;
          cursor: pointer;
        }

        .search-results button:hover {
          background: #f0f8f7;
        }

        .search-results strong {
          font-size: 11px;
          color: #29494d;
        }

        .search-results span,
        .search-results p {
          font-size: 10px;
          color: #849599;
        }

        .search-results p {
          padding: 10px;
        }

        .report-toolbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
        }

        .report-toolbar > span {
          color: #62777a;
          font-size: 12px;
        }

        .report-toolbar > div {
          display: flex;
          gap: 9px;
        }

        .excel-btn {
          background: #e8f6ee;
          color: #218255;
          border: 1px solid #cde9d8;
        }

        .report-paper {
          background: white;
          border: 1px solid #e5e9e9;
          border-radius: 5px;
          padding: 35px 42px 45px;
          min-height: 650px;
          color: #111;
          box-shadow: 0 3px 15px #153b4010;
        }

        .report-company {
          text-align: center;
        }

        .report-company h2 {
          font-size: 14px;
          margin: 0 0 10px;
          font-weight: 700;
        }

        .report-company h3 {
          font-size: 14px;
          margin: 0;
          font-weight: 700;
        }

        .report-date {
          display: grid;
          grid-template-columns: 120px 1fr;
          margin-top: 65px;
          font-size: 13px;
        }

        .report-information {
          margin-top: 35px;
          font-size: 13px;
        }

        .report-information p {
          margin: 0 0 12px;
        }

        .holder-row {
          display: grid;
          grid-template-columns: 1.1fr 0.4fr 1fr;
          align-items: center;
          gap: 15px;
        }

        .holder-row strong {
          font-weight: 500;
        }

        .reference {
          background: #fff500;
          padding: 7px 9px;
        }

        .report-values {
          margin-top: 28px;
          max-width: 920px;
        }

        .report-row {
          min-height: 35px;
          display: grid;
          grid-template-columns: 70% 30%;
          align-items: center;
          padding: 5px 8px;
          font-size: 13px;
        }

        .report-row.highlight {
          background: #fff500;
        }

        .report-row strong {
          font-weight: 500;
        }

        .report-row .red-value {
          color: red;
        }

        .report-footer {
          max-width: 920px;
          margin-top: 26px;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .report-footer div {
          display: grid;
          grid-template-columns: 70% 30%;
          font-size: 13px;
        }

        .report-footer strong {
          font-weight: 700;
        }

        .signature-area {
          display: flex;
          justify-content: space-between;
          gap: 30px;
          margin-top: 80px;
          max-width: 920px;
        }

        .signature-area span {
          font-size: 11px;
          color: #555;
        }

        .signature-area p {
          font-size: 12px;
          margin-top: 30px;
        }

        @media (max-width: 1000px) {
          .filter-grid {
            grid-template-columns: 1fr 1fr;
          }
        }

        @media (max-width: 650px) {
          .dashboard-content {
            padding: 18px 14px;
          }

          .admin-topbar {
            padding: 0 14px;
          }

          .topbar-user {
            display: none;
          }

          .filter-grid {
            grid-template-columns: 1fr;
          }

          .report-paper {
            padding: 25px 16px;
            overflow-x: auto;
          }

          .holder-row {
            grid-template-columns: 1fr;
            gap: 9px;
          }

          .report-date {
            margin-top: 40px;
          }

          .report-row,
          .report-footer div {
            grid-template-columns: 60% 40%;
            font-size: 11px;
          }

          .report-toolbar {
            align-items: flex-start;
            gap: 12px;
            flex-direction: column;
          }

          .signature-area {
            gap: 10px;
          }
        }

        /* PRINT ONLY THE REPORT */
        @media print {
          @page {
            size: A4 portrait;
            margin: 12mm;
          }

          html,
          body {
            background: white !important;
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            min-height: 0 !important;
          }

          body * {
            visibility: hidden !important;
          }

          #print-report,
          #print-report * {
            visibility: visible !important;
          }

          #print-report {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            min-height: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            background: white !important;
            overflow: visible !important;
          }

          #print-report .report-company,
          #print-report .report-information,
          #print-report .report-values,
          #print-report .report-footer,
          #print-report .signature-area {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }

          #print-report .report-row.highlight,
          #print-report .reference {
            background: #fff500 !important;
            print-color-adjust: exact !important;
            -webkit-print-color-adjust: exact !important;
          }

          #print-report .red-value {
            color: red !important;
            print-color-adjust: exact !important;
            -webkit-print-color-adjust: exact !important;
          }

          #print-report .report-paper {
            border: none !important;
            box-shadow: none !important;
          }
        }
      `}</style>
    </div>
  );
}
