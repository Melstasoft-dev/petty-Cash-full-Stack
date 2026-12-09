
"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft, Printer } from "lucide-react";
import Sidebar from "../../components/Sidebar";

export default function IOUChitPage() {
  const router = useRouter();

  return (
    <div className="admin-layout">
      <Sidebar activePage="Payments" />

      <div className="admin-main">
        <header className="topbar">
          <h2>IOU Chit Management</h2>
          <span>Finance Department</span>
        </header>

        <main className="content">
          <div className="page-heading">
            <div>
              <h1>IOU Chit</h1>
              <p>Preview and print the official IOU chit.</p>
            </div>

            <div className="actions">
              <button className="back-btn" onClick={() => router.back()}>
                <ArrowLeft size={16} />
                Back
              </button>

              <button className="print-btn" onClick={() => window.print()}>
                <Printer size={16} />
                Print Chit
              </button>
            </div>
          </div>

          <div className="paper-wrapper">
            <div className="iou-paper">

              {/* HEADER */}
              <table className="chit-table">
                <colgroup>
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "10%" }} />
                </colgroup>

                <tbody>
                  <tr className="header-row">
                    <td colSpan={7}>
                      <strong>BELLVANTAGE (PVT) LTD</strong>
                    </td>
                    <td colSpan={3} className="chit-title">
                      <strong>I.O.U. CHIT (IT)</strong>
                    </td>
                  </tr>

                  <tr className="space-row">
                    <td colSpan={10}></td>
                  </tr>

                  {/* APPLICANT */}
                  <tr className="normal-row">
                    <td colSpan={3}>Name of Applicant</td>
                    <td colSpan={5}>
                      <input />
                    </td>
                    <td colSpan={1}>Date</td>
                    <td>
                      <input type="date" />
                    </td>
                  </tr>

                  <tr className="normal-row">
                    <td colSpan={3}>Division</td>
                    <td colSpan={5}>
                      <input />
                    </td>
                    <td>No.</td>
                    <td>
                      <input />
                    </td>
                  </tr>

                  {/* AMOUNT */}
                  <tr className="amount-row">
                    <td colSpan={1}>AMOUNT</td>
                    <td colSpan={7}>
                      <input />
                    </td>
                    <td>Rs.</td>
                    <td>
                      <input type="number" />
                    </td>
                  </tr>

                  <tr className="amount-words-row">
                    <td colSpan={1}>(In Words)</td>
                    <td colSpan={7}>
                      <input />
                    </td>
                    <td colSpan={1}>(in Figures)</td>
                    <td></td>
                  </tr>

                  {/* REQUIREMENTS */}
                  <tr className="requirements-row">
                    <td colSpan={2}>Requirements</td>
                    <td colSpan={4}>
                      <textarea />
                    </td>
                    <td colSpan={4}>
                      <div className="signature-area">
                        Signature - Applicant
                      </div>
                    </td>
                  </tr>

                  {/* RECOMMENDATION */}
                  <tr className="recommendation-row">
                    <td colSpan={2}>
                      RECOMMENDATION
                    </td>
                    <td colSpan={4}>
                      <textarea />
                    </td>
                    <td colSpan={4}>
                      <div className="signature-area">
                        Authorized by HOD
                      </div>
                    </td>
                  </tr>

                  <tr className="balance-heading">
                    <td colSpan={1}>Bill Value</td>
                    <td colSpan={1}>Balance</td>
                    <td colSpan={4}>
                      Applicant's IOU Outstanding Balance
                    </td>
                    <td colSpan={4}></td>
                  </tr>

                  {/* CASHIER DETAILS */}
                  <tr className="cashier-row">
                    <td colSpan={1}>B/L R T</td>
                    <td colSpan={1}></td>
                    <td colSpan={4}>
                      <div className="signature-area">
                        Cashier's Signature
                      </div>
                    </td>
                    <td colSpan={4}>
                      <div className="signature-area">
                        RECD. APP. SIGNATURE
                      </div>
                    </td>
                  </tr>

                  <tr className="cashier-row">
                    <td colSpan={1}>Date</td>
                    <td colSpan={1}></td>
                    <td colSpan={8}></td>
                  </tr>

                  {/* SEPARATOR */}
                  <tr className="separator-row">
                    <td colSpan={10}>
                      ........................................................................................................................................................................
                    </td>
                  </tr>

                  {/* SETTLEMENTS */}
                  <tr className="settlement-heading">
                    <td colSpan={3}></td>
                    <td colSpan={5}>Settlements</td>
                    <td colSpan={1}>Date</td>
                    <td>
                      <input type="date" />
                    </td>
                  </tr>

                  <tr className="settlement-row">
                    <td colSpan={3}>Name</td>
                    <td colSpan={5}>
                      <input />
                    </td>
                    <td>No.</td>
                    <td>
                      <input />
                    </td>
                  </tr>

                  <tr className="settlement-row">
                    <td colSpan={3}>Amount Paid</td>
                    <td colSpan={5}>Bill Submitted</td>
                    <td colSpan={2}>Cash Returned</td>
                  </tr>

                  <tr className="settlement-value-row">
                    <td colSpan={3}>
                      <input type="number" />
                    </td>
                    <td colSpan={5}>
                      <input type="number" />
                    </td>
                    <td colSpan={2}>
                      <input type="number" />
                    </td>
                  </tr>

                  <tr className="settlement-row">
                    <td colSpan={3}>Excess/Shortage</td>
                    <td colSpan={5}>Returned</td>
                    <td colSpan={2}>Signature</td>
                  </tr>

                  <tr className="settlement-value-row">
                    <td colSpan={3}>
                      <input type="number" />
                    </td>
                    <td colSpan={5}>
                      <input type="number" />
                    </td>
                    <td colSpan={2}>
                      <div className="signature-area">Cashier</div>
                    </td>
                  </tr>

                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>

      <style jsx>{`
        .admin-layout {
          display: flex;
          min-height: 100vh;
          background: #f3f6f7;
        }

        .admin-main {
          flex: 1;
          min-width: 0;
        }

        .topbar {
          height: 70px;
          padding: 0 28px;
          background: white;
          border-bottom: 1px solid #e2e9eb;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .topbar h2 {
          color: #17444a;
          font-size: 17px;
        }

        .topbar span {
          color: #829398;
          font-size: 12px;
        }

        .content {
          padding: 25px;
        }

        .page-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          margin-bottom: 22px;
        }

        .page-heading h1 {
          font-size: 24px;
          color: #12464e;
          margin: 0 0 6px;
        }

        .page-heading p {
          font-size: 12px;
          color: #819398;
          margin: 0;
        }

        .actions {
          display: flex;
          gap: 10px;
        }

        .actions button {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 15px;
          border-radius: 6px;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
        }

        .back-btn {
          background: white;
          border: 1px solid #d7e4e6;
          color: #087d7c;
        }

        .print-btn {
          background: #087d7c;
          border: 1px solid #087d7c;
          color: white;
        }

        .paper-wrapper {
          width: 100%;
          overflow-x: auto;
          padding-bottom: 20px;
        }

        .iou-paper {
          width: 1120px;
          min-height: 790px;
          margin: auto;
          padding: 12px;
          background: white;
          border: 1px solid #dce4e6;
          box-shadow: 0 4px 18px #0000000d;
          color: #111;
        }

        .chit-table {
          width: 100%;
          border-collapse: collapse;
          table-layout: fixed;
          font-family: Arial, sans-serif;
          font-size: 11px;
          color: #111;
        }

        .chit-table td {
          border: 1px solid #222;
          padding: 4px 5px;
          vertical-align: middle;
          overflow: hidden;
        }

        .header-row {
          height: 29px;
          font-size: 14px;
        }

        .header-row td {
          padding: 4px 7px;
        }

        .chit-title {
          text-align: right;
          font-style: italic;
        }

        .space-row {
          height: 18px;
        }

        .normal-row {
          height: 31px;
        }

        .amount-row {
          height: 25px;
        }

        .amount-words-row {
          height: 25px;
        }

        .requirements-row {
          height: 72px;
        }

        .recommendation-row {
          height: 43px;
        }

        .balance-heading {
          height: 29px;
        }

        .cashier-row {
          height: 35px;
        }

        .separator-row {
          height: 35px;
          text-align: center;
          border: none;
          color: #555;
          letter-spacing: 1px;
        }

        .separator-row td {
          border-left: none;
          border-right: none;
          border-top: none;
          border-bottom: none;
        }

        .settlement-heading {
          height: 25px;
          text-align: left;
        }

        .settlement-heading td {
          font-weight: 600;
        }

        .settlement-row {
          height: 30px;
        }

        .settlement-value-row {
          height: 30px;
        }

        .chit-table input,
        .chit-table textarea {
          width: 100%;
          height: 100%;
          min-height: 20px;
          padding: 2px 4px;
          border: none;
          outline: none;
          background: transparent;
          color: #111;
          font-family: Arial, sans-serif;
          font-size: 11px;
          box-sizing: border-box;
        }

        .chit-table textarea {
          resize: none;
          min-height: 45px;
        }

        .signature-area {
          display: flex;
          align-items: flex-end;
          height: 100%;
          min-height: 28px;
          padding-bottom: 3px;
        }

        @media (max-width: 700px) {
          .content {
            padding: 14px;
          }

          .page-heading {
            align-items: flex-start;
            flex-direction: column;
          }
        }

        @media print {
          @page {
            size: A4 landscape;
            margin: 5mm;
          }

          :global(html),
          :global(body) {
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
          }

          .admin-layout {
            display: block !important;
            min-height: 0 !important;
            background: white !important;
          }

          :global(.admin-layout > aside),
          :global(.admin-layout > nav),
          .topbar,
          .page-heading {
            display: none !important;
          }

          .admin-main,
          .content,
          .paper-wrapper {
            display: block !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: visible !important;
          }

          .iou-paper {
            width: 100% !important;
            min-height: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            box-shadow: none !important;
          }

          .chit-table {
            width: 100% !important;
            font-size: 10px !important;
          }

          .chit-table td {
            border: 1px solid #111 !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          .chit-table input,
          .chit-table textarea {
            color: black !important;
            font-size: 10px !important;
          }
        }
      `}</style>
    </div>
  );
}
