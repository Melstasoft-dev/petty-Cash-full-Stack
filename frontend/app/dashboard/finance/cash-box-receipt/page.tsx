
"use client";

import { useState } from "react";
import { UserRound, Upload, X, Search } from "lucide-react";
import Sidebar from "../../../components/Sidebar";

type Receipt = {
  date: string;
  reference: string;
  receivedBy: string;
  amount: number;
};

const initialReceipts: Receipt[] = [
  {
    date: "12 Oct",
    reference: "CBR-016",
    receivedBy: "Financial User",
    amount: 20000,
  },
  {
    date: "02 Oct",
    reference: "CBR-015",
    receivedBy: "Financial User",
    amount: 15000,
  },
  {
    date: "21 Sep",
    reference: "CBR-014",
    receivedBy: "Financial User",
    amount: 10000,
  },
  {
    date: "05 Sep",
    reference: "CBR-013",
    receivedBy: "Financial User",
    amount: 25000,
  },
];

export default function CashBoxReceiptPage() {
  const [account, setAccount] = useState("IT petty cash account");
  const [receivedBy, setReceivedBy] = useState("Financial User");
  const [amount, setAmount] = useState("");
  const [dateReceived, setDateReceived] = useState("2026-10-27");
  const [reference, setReference] = useState("");
  const [remarks, setRemarks] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [receipts, setReceipts] = useState(initialReceipts);
  const [search, setSearch] = useState("");

  const formatAmount = (value: number) =>
    value.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const filteredReceipts = receipts.filter((receipt) => {
    const term = search.toLowerCase().trim();

    return (
      receipt.reference.toLowerCase().includes(term) ||
      receipt.receivedBy.toLowerCase().includes(term) ||
      receipt.date.toLowerCase().includes(term)
    );
  });

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const numericAmount = Number(amount);

    if (!amount || numericAmount <= 0) {
      alert("Please enter a valid receipt amount.");
      return;
    }

    if (!reference.trim()) {
      alert("Please enter a reference number.");
      return;
    }

    const newReceipt: Receipt = {
      date: new Date(dateReceived + "T12:00:00").toLocaleDateString(
        "en-GB",
        { day: "2-digit", month: "short" }
      ),
      reference: reference.trim(),
      receivedBy,
      amount: numericAmount,
    };

    setReceipts((previous) => [newReceipt, ...previous]);

    setAmount("");
    setReference("");
    setRemarks("");
    setFile(null);

    alert("Receipt added successfully.");
  };

  const handleCancel = () => {
    setAmount("");
    setReference("");
    setRemarks("");
    setFile(null);
  };

  return (
    <div className="admin-layout">
      <Sidebar activePage="Cash Box Receipt" />

      <div className="admin-main">
        {/* Top Navigation */}
        <header className="admin-topbar">
          <div className="admin-search">
            <Search size={17} />

            <input
              type="search"
              placeholder="Search anything..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search anything"
            />
          </div>

          <div className="admin-profile">
            <div className="profile-avatar">
              <UserRound size={17} />
            </div>

            <div>
              <p className="profile-name">Financial User</p>
              <p className="profile-role">Finance administrator</p>
            </div>
          </div>
        </header>

        <main className="dashboard-content">
          <div className="receipt-page">
            {/* Page Heading */}
            <div className="receipt-heading">
              <div>
                <h1>Cash Box Receipt</h1>
                <p>
                  Record cash received into a petty cash account.
                </p>
              </div>
            </div>

            <div className="receipt-grid">
              {/* New Receipt Form */}
              <section className="receipt-panel">
                <h2>New receipt</h2>

                <form onSubmit={handleSubmit}>
                  <div className="receipt-form-grid">
                    <div className="receipt-field">
                      <label>Account</label>

                      <select
                        value={account}
                        onChange={(e) => setAccount(e.target.value)}
                      >
                        <option>IT petty cash account</option>
                        <option>Head Office petty cash account</option>
                        <option>Operations petty cash account</option>
                        <option>Administration petty cash account</option>
                      </select>
                    </div>

                    <div className="receipt-field">
                      <label>Received by</label>

                      <input
                        type="text"
                        value={receivedBy}
                        onChange={(e) => setReceivedBy(e.target.value)}
                        required
                      />
                    </div>

                    <div className="receipt-field">
                      <label>Amount (Rs.)</label>

                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        placeholder="Enter amount"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        required
                      />
                    </div>

                    <div className="receipt-field">
                      <label>Date received</label>

                      <input
                        type="date"
                        value={dateReceived}
                        onChange={(e) => setDateReceived(e.target.value)}
                        required
                      />
                    </div>

                    <div className="receipt-field">
                      <label>Reference no.</label>

                      <input
                        type="text"
                        placeholder="Enter reference number"
                        value={reference}
                        onChange={(e) => setReference(e.target.value)}
                        required
                      />
                    </div>

                    <div className="receipt-field">
                      <label>Remarks</label>

                      <input
                        type="text"
                        placeholder="Add a note (optional)"
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* File Upload */}
                  <label className="receipt-upload">
                    {file ? (
                      <div className="selected-file">
                        <span>{file.name}</span>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            setFile(null);
                          }}
                          aria-label="Remove attachment"
                        >
                          <X size={15} />
                        </button>
                      </div>
                    ) : (
                      <>
                        <Upload size={17} />
                        <span>
                          Drop the receipt here or choose a file
                        </span>
                      </>
                    )}

                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) =>
                        setFile(e.target.files?.[0] ?? null)
                      }
                    />
                  </label>

                  {/* Buttons */}
                  <div className="receipt-actions">
                    <button type="submit" className="receipt-save">
                      Save receipt
                    </button>

                    <button
                      type="button"
                      className="receipt-cancel"
                      onClick={handleCancel}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </section>

              {/* Recent Receipts */}
              <section className="receipt-panel recent-panel">
                <h2>Recent receipts</h2>

                <div className="receipt-table-wrapper">
                  <table className="receipt-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Reference</th>
                        <th>Received by</th>
                        <th className="amount-column">
                          Amount (Rs.)
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredReceipts.map((receipt, index) => (
                        <tr key={`${receipt.reference}-${index}`}>
                          <td>{receipt.date}</td>

                          <td className="receipt-reference">
                            {receipt.reference}
                          </td>

                          <td>{receipt.receivedBy}</td>

                          <td className="amount-column">
                            {formatAmount(receipt.amount)}
                          </td>
                        </tr>
                      ))}

                      {filteredReceipts.length === 0 && (
                        <tr>
                          <td colSpan={4} className="receipt-empty">
                            No receipts found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          </div>
        </main>
      </div>

      <style jsx>{`
        .receipt-page {
          width: 100%;
          color: #173e49;
        }

        .receipt-heading {
          margin-bottom: 18px;
        }

        .receipt-heading h1 {
          margin: 0 0 5px;
          color: #005461;
          font-size: 24px;
          font-weight: 700;
        }

        .receipt-heading p {
          margin: 0;
          color: #82969c;
          font-size: 12px;
        }

        .receipt-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
          gap: 14px;
          align-items: start;
        }

        .receipt-panel {
          min-width: 0;
          padding: 16px;
          border: 1px solid #dce8e9;
          border-radius: 11px;
          background: #fff;
        }

        .receipt-panel h2 {
          margin: 0 0 13px;
          color: #173e49;
          font-size: 13px;
          font-weight: 700;
        }

        .receipt-form-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px 14px;
        }

        .receipt-field {
          display: flex;
          min-width: 0;
          flex-direction: column;
          gap: 5px;
        }

        .receipt-field label {
          color: #173e49;
          font-size: 11px;
          font-weight: 500;
        }

        .receipt-field input,
        .receipt-field select {
          width: 100%;
          min-width: 0;
          height: 32px;
          padding: 0 10px;
          border: 1px solid #48bdb5;
          border-radius: 7px;
          outline: none;
          background: #fff;
          color: #173e49;
          font-family: inherit;
          font-size: 11px;
        }

        .receipt-field input:focus,
        .receipt-field select:focus {
          border-color: #087d7c;
          box-shadow: 0 0 0 2px rgba(8, 125, 124, 0.08);
        }

        .receipt-upload {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          min-height: 48px;
          margin-top: 12px;
          padding: 8px 12px;
          border: 1px dashed #48bdb5;
          border-radius: 8px;
          color: #718991;
          font-size: 11px;
          cursor: pointer;
        }

        .receipt-upload:hover {
          background: #f0faf8;
        }

        .receipt-upload input {
          display: none;
        }

        .selected-file {
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 100%;
          gap: 10px;
          color: #005b68;
        }

        .selected-file span {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .selected-file button {
          display: flex;
          align-items: center;
          justify-content: center;
          border: 0;
          background: transparent;
          color: #c53d48;
          cursor: pointer;
        }

        .receipt-actions {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-top: 12px;
        }

        .receipt-save,
        .receipt-cancel {
          height: 32px;
          padding: 0 15px;
          border-radius: 7px;
          font-family: inherit;
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
        }

        .receipt-save {
          border: 1px solid #00616c;
          background: #00616c;
          color: white;
        }

        .receipt-save:hover {
          background: #087d7c;
        }

        .receipt-cancel {
          border: 1px solid #087d7c;
          background: white;
          color: #00616c;
        }

        .receipt-cancel:hover {
          background: #eaf7f5;
        }

        .receipt-table-wrapper {
          width: 100%;
          overflow-x: auto;
        }

        .receipt-table {
          width: 100%;
          border-collapse: collapse;
          text-align: left;
          white-space: nowrap;
        }

        .receipt-table th {
          padding: 9px 7px;
          border-bottom: 1px solid #dce8e9;
          color: #718991;
          font-size: 10px;
          font-weight: 500;
        }

        .receipt-table td {
          padding: 10px 7px;
          border-bottom: 1px solid #edf1f1;
          color: #47636b;
          font-size: 10px;
        }

        .receipt-table .amount-column {
          text-align: right;
        }

        .receipt-reference {
          color: #173e49 !important;
          font-weight: 600;
        }

        .receipt-empty {
          padding: 25px !important;
          text-align: center;
          color: #82969c !important;
        }

        @media (max-width: 1050px) {
          .receipt-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 550px) {
          .receipt-form-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}
