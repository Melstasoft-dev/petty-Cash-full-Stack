"use client";

import { useMemo, useState } from "react";
import { Search, Plus, Eye, Printer, X, FileText } from "lucide-react";
import Sidebar from "../../components/Sidebar";

type GRN = {
  id: number;
  grnNo: string;
  purpose: string;
  receivedDate: string;
  qty: string;
  purchasedBy: string;
  purchaseRequestedBy: string;
  condition: string;
};

const initialGRNs: GRN[] = [
  {
    id: 1,
    grnNo: "GRN-2026-001",
    purpose: "Office stationery",
    receivedDate: "2026-11-01",
    qty: "10 Reams A4 Paper, 50 Pens",
    purchasedBy: "Amaya Perera",
    purchaseRequestedBy: "Kasun Fernando",
    condition: "All goods received in good condition.",
  },
];

export default function GRNPage() {
  const [grns, setGrns] = useState<GRN[]>(initialGRNs);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [selectedGRN, setSelectedGRN] = useState<GRN | null>(null);

  const [purpose, setPurpose] = useState("");
  const [receivedDate, setReceivedDate] = useState("");
  const [qty, setQty] = useState("");
  const [purchasedBy, setPurchasedBy] = useState("");
  const [purchaseRequestedBy, setPurchaseRequestedBy] = useState("");
  const [condition, setCondition] = useState(
    "All goods received in good condition."
  );

  const filteredGRNs = useMemo(() => {
    const q = search.toLowerCase();
    return grns.filter((grn) =>
      `${grn.grnNo} ${grn.purpose} ${grn.purchasedBy} ${grn.purchaseRequestedBy}`
        .toLowerCase()
        .includes(q)
    );
  }, [grns, search]);

  const resetForm = () => {
    setPurpose("");
    setReceivedDate("");
    setQty("");
    setPurchasedBy("");
    setPurchaseRequestedBy("");
    setCondition("All goods received in good condition.");
  };

  const saveGRN = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const year = new Date().getFullYear();
    const nextNumber =
      Math.max(
        0,
        ...grns.map((g) => Number(g.grnNo.split("-").at(-1)) || 0)
      ) + 1;

    const newGRN: GRN = {
      id: Date.now(),
      grnNo: `GRN-${year}-${String(nextNumber).padStart(3, "0")}`,
      purpose,
      receivedDate,
      qty,
      purchasedBy,
      purchaseRequestedBy,
      condition,
    };

    setGrns((previous) => [newGRN, ...previous]);
    setShowForm(false);
    resetForm();
  };

  const openCreateForm = () => {
    resetForm();
    setShowForm(true);
  };

  return (
    <div className="admin-layout">
      <Sidebar activePage="GRN Management" />

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-search">
            <Search size={17} />
            <input placeholder="Search anything..." />
          </div>
          <div className="admin-profile">
            <div className="profile-avatar">A</div>
            <div>
              <p className="profile-name">Admin User</p>
              <p className="profile-role">System administrator</p>
            </div>
          </div>
        </header>

        <main className="dashboard-content grn-page">
          <div className="grn-heading">
            <div>
              <h1>GRN Management</h1>
              
            </div>
            <button className="grn-primary-btn" onClick={openCreateForm}>
              <Plus size={17} /> Create GRN
            </button>
          </div>

          <div className="grn-summary">
            <FileText size={22} />
            <div>
              <span>Total GRNs</span>
              <strong>{grns.length}</strong>
            </div>
          </div>

          <section className="grn-card">
            <div className="grn-toolbar">
              <h2>Goods Received Notes</h2>
              <div className="grn-search">
                <Search size={16} />
                <input
                  placeholder="Search GRN or purpose..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="grn-table-wrap">
              <table className="grn-table">
                <thead>
                  <tr>
                    <th>GRN Number</th>
                    <th>Purpose</th>
                    <th>Date Received</th>
                    <th>QTY</th>
                    <th>Purchased By</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredGRNs.map((grn) => (
                    <tr key={grn.id}>
                      <td className="grn-number">{grn.grnNo}</td>
                      <td>{grn.purpose}</td>
                      <td>{grn.receivedDate}</td>
                      <td>{grn.qty}</td>
                      <td>{grn.purchasedBy}</td>
                      <td>
                        <button
                          className="grn-icon-btn"
                          title="View / Print GRN"
                          onClick={() => setSelectedGRN(grn)}
                        >
                          <Eye size={17} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredGRNs.length === 0 && (
                    <tr>
                      <td colSpan={6} className="grn-empty">
                        No GRN records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>

      {showForm && (
        <div className="grn-overlay">
          <form className="grn-modal" onSubmit={saveGRN}>
            <div className="grn-modal-heading">
              <div>
                <h2>Create Goods Received Note</h2>
                <p>Enter the details shown on the petty cash GRN voucher.</p>
              </div>
              <button
                type="button"
                className="grn-close"
                onClick={() => setShowForm(false)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="grn-form-grid">
              <label>
                Purpose *
                <input
                  required
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="Enter purpose"
                />
              </label>
              <label>
                Date of Received *
                <input
                  required
                  type="date"
                  value={receivedDate}
                  onChange={(e) => setReceivedDate(e.target.value)}
                />
              </label>
              <label className="grn-full">
                QTY *
                <textarea
                  required
                  rows={3}
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                  placeholder="Enter quantity / goods received"
                />
              </label>
              <label>
                Purchased By *
                <input
                  required
                  value={purchasedBy}
                  onChange={(e) => setPurchasedBy(e.target.value)}
                  placeholder="Name"
                />
              </label>
              <label>
                Purchase Requested By *
                <input
                  required
                  value={purchaseRequestedBy}
                  onChange={(e) => setPurchaseRequestedBy(e.target.value)}
                  placeholder="Name"
                />
              </label>
              <label className="grn-full">
                Condition Of Goods
                <textarea
                  rows={2}
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                />
              </label>
            </div>

            <div className="grn-modal-actions">
              <button
                type="button"
                className="grn-cancel-btn"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
              <button type="submit" className="grn-primary-btn">
                Save GRN
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedGRN && (
        <div className="grn-overlay">
          <div className="grn-modal grn-voucher-modal">
            <div className="grn-voucher" id="grn-voucher">
              <div className="grn-logo-placeholder">
                <strong>BELLVANTAGE</strong>
                <small>aspirations delivered</small>
              </div>

              <h2 className="grn-voucher-title">
                Goods Received Note For Petty Cash
              </h2>

              <div className="grn-voucher-fields">
                <div className="grn-voucher-line">
                  <span>Purpose:</span>
                  <strong>{selectedGRN.purpose}</strong>
                  <span className="grn-voucher-label">GRN No</span>
                  <strong>{selectedGRN.grnNo}</strong>
                </div>

                <div className="grn-voucher-line grn-date-line">
                  <span>Date of Received</span>
                  <b>:</b>
                  <strong>{selectedGRN.receivedDate}</strong>
                </div>

                <div className="grn-voucher-qty">
                  <span>QTY</span>
                  <b>:</b>
                  <strong>{selectedGRN.qty}</strong>
                </div>

                <div className="grn-purchased-row">
                  <div>
                    <span>Purchased by:</span>
                    <strong>{selectedGRN.purchasedBy}</strong>
                  </div>
                  <div>
                    <span>Purchase requested by:</span>
                    <strong>{selectedGRN.purchaseRequestedBy}</strong>
                  </div>
                </div>

                <div className="grn-condition">
                  <strong>Condition Of Goods</strong>
                  <b>:</b>
                  <span>{selectedGRN.condition}</span>
                </div>
              </div>

              <div className="grn-signature-row">
                <div>
                  <span className="grn-signature-line" />
                  <strong>Executive Operations</strong>
                </div>
                <div>
                  <span className="grn-signature-line" />
                  <strong>Head of Division</strong>
                </div>
              </div>
            </div>

            <div className="grn-modal-actions no-print">
              <button
                className="grn-cancel-btn"
                onClick={() => setSelectedGRN(null)}
              >
                Close
              </button>
              <button
                className="grn-primary-btn"
                onClick={() => window.print()}
              >
                <Printer size={16} /> Print GRN
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        .grn-page { color: #183b40; }
        .grn-heading { display:flex; justify-content:space-between; align-items:center; gap:16px; margin-bottom:24px; }
        .grn-heading h1 { color:#005461; font-size:25px; font-weight:750; }
        .grn-subtitle { color:#71858a; font-size:13px; margin-top:5px; }
        .grn-primary-btn { display:inline-flex; align-items:center; justify-content:center; gap:8px; background:#087d7c; color:white; border:0; border-radius:8px; padding:11px 16px; font-size:13px; font-weight:650; cursor:pointer; }
        .grn-primary-btn:hover { background:#005f61; }
        .grn-summary { display:flex; align-items:center; gap:14px; background:white; border:1px solid #e3ebec; border-radius:12px; padding:16px 19px; width:220px; margin-bottom:20px; color:#249e94; }
        .grn-summary div { display:flex; flex-direction:column; gap:4px; }
        .grn-summary span { color:#71858a; font-size:12px; }
        .grn-summary strong { color:#005461; font-size:21px; }
        .grn-card { background:white; border:1px solid #e3ebec; border-radius:12px; padding:20px; }
        .grn-toolbar { display:flex; align-items:center; justify-content:space-between; gap:15px; margin-bottom:18px; }
        .grn-toolbar h2 { color:#16474d; font-size:16px; font-weight:700; }
        .grn-search { display:flex; align-items:center; gap:8px; border:1px solid #dce6e7; border-radius:8px; padding:0 11px; width:min(340px,100%); color:#819396; }
        .grn-search input { height:39px; width:100%; border:0; outline:0; font-size:12px; color:#24464a; }
        .grn-table-wrap { overflow-x:auto; }
        .grn-table { width:100%; border-collapse:collapse; min-width:700px; text-align:left; }
        .grn-table th { background:#f3f8f8; color:#627a7e; font-size:11px; font-weight:700; padding:13px 12px; white-space:nowrap; }
        .grn-table td { padding:14px 12px; border-bottom:1px solid #edf1f1; font-size:12px; color:#50676b; }
        .grn-number { color:#087d7c !important; font-weight:700; }
        .grn-icon-btn { border:1px solid #dcebea; color:#087d7c; background:#f3fbf9; border-radius:7px; padding:7px; cursor:pointer; }
        .grn-empty { text-align:center; padding:35px !important; color:#89999c !important; }
        .grn-overlay { position:fixed; inset:0; z-index:1000; background:rgba(10,35,39,.48); display:flex; align-items:center; justify-content:center; padding:20px; }
        .grn-modal { width:min(760px,100%); max-height:92vh; overflow-y:auto; background:white; border-radius:14px; padding:23px; box-shadow:0 20px 60px #001f2633; }
        .grn-modal-heading { display:flex; justify-content:space-between; align-items:flex-start; gap:15px; border-bottom:1px solid #e8eeee; padding-bottom:17px; margin-bottom:20px; }
        .grn-modal-heading h2 { color:#005461; font-size:19px; font-weight:750; }
        .grn-modal-heading p { color:#7c8e91; font-size:12px; margin-top:5px; }
        .grn-close { border:0; background:#f0f5f5; color:#52696c; border-radius:7px; padding:7px; cursor:pointer; }
        .grn-form-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px; }
        .grn-modal label { display:flex; flex-direction:column; gap:7px; color:#476267; font-size:12px; font-weight:650; }
        .grn-modal input, .grn-modal textarea { width:100%; border:1px solid #dce6e7; border-radius:7px; padding:10px 11px; outline:none; color:#24464a; background:white; font-size:12px; }
        .grn-modal input:focus, .grn-modal textarea:focus { border-color:#249e94; box-shadow:0 0 0 3px #249e9418; }
        .grn-full { grid-column:1 / -1; }
        .grn-modal-actions { display:flex; justify-content:flex-end; gap:10px; margin-top:22px; }
        .grn-cancel-btn { border:1px solid #dce5e6; color:#607579; background:white; border-radius:8px; padding:10px 16px; cursor:pointer; font-size:13px; }
        .grn-voucher-modal { width:min(1100px,100%); padding:18px; }
        .grn-voucher {
          position:relative;
          background:#fff;
          color:#080808;
          width:100%;
          min-height:650px;
          padding:62px 58px 35px;
          font-family:Arial,sans-serif;
          box-sizing:border-box;
        }
        .grn-logo-placeholder {
          position:absolute; right:25px; top:10px; width:120px; height:75px;
          display:flex; flex-direction:column; align-items:center; justify-content:center;
          color:#777; border:1px dashed #ddd; font-size:13px; letter-spacing:1px;
        }
        .grn-logo-placeholder small { font-size:8px; letter-spacing:0; margin-top:3px; }
        .grn-voucher-title {
          text-align:center; font-size:21px; font-weight:700; font-style:italic;
          text-decoration:underline; margin:8px 0 62px; padding-right:100px;
        }
        .grn-voucher-fields { font-size:18px; }
        .grn-voucher-line {
          display:grid;
          grid-template-columns:minmax(0,1fr) minmax(0,1fr);
          gap:28px;
          align-items:end;
          margin-bottom:34px;
        }
        .grn-voucher-line > span:first-child,
        .grn-voucher-line > .grn-voucher-label { white-space:nowrap; }
        .grn-voucher-line > strong {
          display:block; min-width:0; font-weight:400; border-bottom:2px dotted #222;
          padding:0 5px 5px; min-height:28px; line-height:22px; overflow-wrap:anywhere;
        }
        .grn-voucher-line > span:first-child { grid-column:1; grid-row:1; }
        .grn-voucher-line > strong:nth-child(2) { grid-column:1; grid-row:1; margin-left:94px; }
        .grn-voucher-line > .grn-voucher-label { grid-column:2; grid-row:1; }
        .grn-voucher-line > strong:nth-child(4) { grid-column:2; grid-row:1; margin-left:75px; }
        .grn-date-line {
          display:grid; grid-template-columns:auto 12px minmax(180px,360px);
          justify-content:center; align-items:end; gap:10px; margin:0 auto 35px;
        }
        .grn-date-line strong, .grn-voucher-qty strong {
          display:block; font-weight:400; border-bottom:2px dotted #222;
          min-height:28px; padding:0 5px 5px; line-height:22px; overflow-wrap:anywhere;
        }
        .grn-voucher-qty {
          display:grid; grid-template-columns:55px 12px minmax(180px,360px);
          justify-content:center; align-items:end; gap:10px; margin:0 auto 85px;
        }
        .grn-purchased-row {
          display:grid; grid-template-columns:1fr 1.2fr; gap:25px;
          margin-bottom:62px; align-items:end;
        }
        .grn-purchased-row div { display:flex; align-items:end; gap:10px; min-width:0; }
        .grn-purchased-row span { white-space:nowrap; }
        .grn-purchased-row strong {
          display:block; font-weight:400; border-bottom:2px dotted #222;
          flex:1; min-width:40px; padding:0 5px 5px; min-height:28px;
          line-height:22px; overflow-wrap:anywhere;
        }
        .grn-condition {
          display:grid; grid-template-columns:auto 12px 1fr; align-items:baseline;
          gap:14px; font-weight:700; margin-bottom:82px;
        }
        .grn-condition span { font-weight:700; }
        .grn-signature-row {
          display:grid; grid-template-columns:1fr 1fr; gap:90px;
          text-align:center; align-items:end;
        }
        .grn-signature-row div { display:flex; flex-direction:column; align-items:center; gap:8px; }
        .grn-signature-line { display:block; width:85%; border-top:2px dotted #222; height:1px; }
        .grn-signature-row strong { font-size:17px; font-weight:400; }
        @media(max-width:700px) {
          .grn-heading, .grn-toolbar { align-items:stretch; flex-direction:column; }
          .grn-form-grid { grid-template-columns:1fr; }
          .grn-full { grid-column:auto; }
          .grn-search { width:100%; }
          .grn-voucher { padding:95px 18px 25px; min-height:0; }
          .grn-voucher-title { margin:0 0 40px; font-size:17px; padding:0; }
          .grn-voucher-line { grid-template-columns:1fr; gap:18px; }
          .grn-voucher-line > span:first-child,
          .grn-voucher-line > strong:nth-child(2),
          .grn-voucher-line > .grn-voucher-label,
          .grn-voucher-line > strong:nth-child(4) {
            grid-column:auto; grid-row:auto; margin-left:0;
          }
          .grn-date-line, .grn-voucher-qty { justify-content:start; }
          .grn-purchased-row { grid-template-columns:1fr; gap:25px; margin-bottom:40px; }
          .grn-condition { grid-template-columns:auto 12px 1fr; margin-bottom:45px; }
          .grn-signature-row { gap:25px; }
        }
        @page { size:A4 landscape; margin:10mm; }
        @media print {
          body * { visibility:hidden !important; }
          .grn-voucher, .grn-voucher * { visibility:visible !important; }
          .grn-voucher { position:absolute; left:0; top:0; width:100%; min-height:0; padding:18mm 14mm 8mm; }
          .grn-overlay { position:static; display:block; background:white; padding:0; }
          .grn-modal { border:0; box-shadow:none; width:100%; max-height:none; overflow:visible; padding:0; }
          .grn-modal-actions, .no-print, .grn-logo-placeholder { display:none !important; }
        }
      `}</style>
    </div>
  );
}
