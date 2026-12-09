"use client";

import { useState } from "react";
import {
  Search, Plus, Pencil, Trash2, ArrowUp, ArrowDown, X, Save,
  Building2, ShieldCheck, FileSignature, GripVertical
} from "lucide-react";
import Sidebar from "../../../components/Sidebar";

type ApprovalLevel = {
  id: number;
  name: string;
  role: string;
  required: boolean;
  min: string;
  max: string;
};

type SignatureField = {
  id: number;
  label: string;
  role: string;
  required: boolean;
  showEmployeeNo: boolean;
};

type Workflow = {
  id: number;
  company: string;
  enabled: boolean;
  levels: ApprovalLevel[];
  signatures: SignatureField[];
};

const approverRoles = [
  "Employee", "Department Head", "Division Head", "Finance User",
  "Finance Manager", "Accountant", "General Manager", "Director",
  "Chief Financial Officer"
];

const initialWorkflows: Workflow[] = [
  {
    id: 1,
    company: "Melsta",
    enabled: true,
    levels: [
      { id: 11, name: "Department Head Approval", role: "Department Head", required: true, min: "0", max: "" },
      { id: 12, name: "Finance Review", role: "Finance Manager", required: true, min: "0", max: "" }
    ],
    signatures: [
      { id: 101, label: "Received By", role: "Employee", required: true, showEmployeeNo: true },
      { id: 102, label: "Dept. Head", role: "Department Head", required: true, showEmployeeNo: true },
      { id: 103, label: "Recommended By", role: "Division Head", required: true, showEmployeeNo: true },
      { id: 104, label: "Accountant", role: "Accountant", required: true, showEmployeeNo: true }
    ]
  },
  {
    id: 2,
    company: "Bellvantage",
    enabled: true,
    levels: [
      { id: 21, name: "Department Approval", role: "Department Head", required: true, min: "0", max: "" },
      { id: 22, name: "Division Approval", role: "Division Head", required: true, min: "0", max: "" },
      { id: 23, name: "Finance Approval", role: "Finance Manager", required: true, min: "0", max: "" }
    ],
    signatures: [
      { id: 201, label: "Received By", role: "Employee", required: true, showEmployeeNo: true },
      { id: 202, label: "Head of Division", role: "Division Head", required: true, showEmployeeNo: true },
      { id: 203, label: "Accountant", role: "Accountant", required: true, showEmployeeNo: true }
    ]
  }
];

type Tab = "approvals" | "signatures";

export default function ApprovalHierarchyPage() {
  const [workflows, setWorkflows] = useState<Workflow[]>(initialWorkflows);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(1);
  const [editorOpen, setEditorOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("approvals");
  const [draftLevels, setDraftLevels] = useState<ApprovalLevel[]>([]);
  const [draftSignatures, setDraftSignatures] = useState<SignatureField[]>([]);
  const [workflowEnabled, setWorkflowEnabled] = useState(true);

  const [levelFormOpen, setLevelFormOpen] = useState(false);
  const [editingLevelId, setEditingLevelId] = useState<number | null>(null);
  const [levelName, setLevelName] = useState("");
  const [levelRole, setLevelRole] = useState("Department Head");
  const [levelRequired, setLevelRequired] = useState(true);
  const [minAmount, setMinAmount] = useState("0");
  const [maxAmount, setMaxAmount] = useState("");

  const [signatureFormOpen, setSignatureFormOpen] = useState(false);
  const [editingSignatureId, setEditingSignatureId] = useState<number | null>(null);
  const [signatureLabel, setSignatureLabel] = useState("");
  const [signatureRole, setSignatureRole] = useState("Employee");
  const [signatureRequired, setSignatureRequired] = useState(true);
  const [showEmployeeNo, setShowEmployeeNo] = useState(true);

  const [addCompanyOpen, setAddCompanyOpen] = useState(false);
  const [newCompanyName, setNewCompanyName] = useState("");

  const selected = workflows.find(w => w.id === selectedId);
  const filtered = workflows.filter(w => w.company.toLowerCase().includes(search.toLowerCase()));

  function openEditor(workflow: Workflow, tab: Tab = "approvals") {
    setSelectedId(workflow.id);
    setDraftLevels(workflow.levels.map(x => ({ ...x })));
    setDraftSignatures(workflow.signatures.map(x => ({ ...x })));
    setWorkflowEnabled(workflow.enabled);
    setActiveTab(tab);
    setEditorOpen(true);
    setLevelFormOpen(false);
    setSignatureFormOpen(false);
  }

  function addCompany(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const name = newCompanyName.trim();
    if (!name) return;
    if (workflows.some(w => w.company.toLowerCase() === name.toLowerCase())) {
      alert("A workflow already exists for this company.");
      return;
    }
    const id = Math.max(0, ...workflows.map(w => w.id)) + 1;
    const company: Workflow = { id, company: name, enabled: true, levels: [], signatures: [] };
    setWorkflows(old => [...old, company]);
    setNewCompanyName("");
    setAddCompanyOpen(false);
    openEditor(company, "approvals");
  }

  function startNewLevel() {
    setEditingLevelId(null); setLevelName(""); setLevelRole("Department Head");
    setLevelRequired(true); setMinAmount("0"); setMaxAmount(""); setLevelFormOpen(true);
    setSignatureFormOpen(false);
  }

  function editLevel(item: ApprovalLevel) {
    setEditingLevelId(item.id); setLevelName(item.name); setLevelRole(item.role);
    setLevelRequired(item.required); setMinAmount(item.min); setMaxAmount(item.max);
    setLevelFormOpen(true); setSignatureFormOpen(false);
  }

  function saveLevel(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const item: ApprovalLevel = {
      id: editingLevelId ?? Date.now(), name: levelName.trim(), role: levelRole,
      required: levelRequired, min: minAmount, max: maxAmount
    };
    setDraftLevels(old => editingLevelId
      ? old.map(x => x.id === editingLevelId ? item : x)
      : [...old, item]);
    setLevelFormOpen(false);
  }

  function moveLevel(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= draftLevels.length) return;
    setDraftLevels(old => {
      const next = [...old];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function startNewSignature() {
    setEditingSignatureId(null); setSignatureLabel(""); setSignatureRole("Employee");
    setSignatureRequired(true); setShowEmployeeNo(true); setSignatureFormOpen(true);
    setLevelFormOpen(false);
  }

  function editSignature(item: SignatureField) {
    setEditingSignatureId(item.id); setSignatureLabel(item.label); setSignatureRole(item.role);
    setSignatureRequired(item.required); setShowEmployeeNo(item.showEmployeeNo);
    setSignatureFormOpen(true); setLevelFormOpen(false);
  }

  function saveSignature(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const item: SignatureField = {
      id: editingSignatureId ?? Date.now(), label: signatureLabel.trim(), role: signatureRole,
      required: signatureRequired, showEmployeeNo
    };
    setDraftSignatures(old => editingSignatureId
      ? old.map(x => x.id === editingSignatureId ? item : x)
      : [...old, item]);
    setSignatureFormOpen(false);
  }

  function moveSignature(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= draftSignatures.length) return;
    setDraftSignatures(old => {
      const next = [...old];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function saveWorkflow() {
    if (!draftLevels.length) {
      alert("Add at least one approval level before saving.");
      return;
    }
    setWorkflows(old => old.map(w => w.id === selectedId
      ? { ...w, levels: draftLevels, signatures: draftSignatures, enabled: workflowEnabled }
      : w));
    setEditorOpen(false);
  }

  return (
    <div className="admin-layout">
      <Sidebar activePage="Approval Hierarchy" />
      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-search"><Search size={17} /><input placeholder="Search anything..." /></div>
          <div className="admin-profile">
            <div className="profile-avatar">A</div>
            <div><p className="profile-name">Admin User</p><p className="profile-role">System administrator</p></div>
          </div>
        </header>

        <main className="dashboard-content approval-config-page">
          <div className="ac-heading">
            <div><h1>Approval & Voucher Configuration</h1></div>
            <ShieldCheck size={28} />
          </div>
         

          <section className="ac-card">
            <div className="ac-toolbar">
              <div><h2>Company Configurations</h2><p>{workflows.length} configured companies</p></div>
              <div className="ac-toolbar-actions">
                <div className="ac-search"><Search size={15}/><input placeholder="Search company..." value={search} onChange={e => setSearch(e.target.value)}/></div>
                <button className="ac-primary" onClick={() => setAddCompanyOpen(true)}><Plus size={15}/> Add Company Workflow</button>
              </div>
            </div>

            <div className="ac-company-list">
              {filtered.map(w => (
                <article className="ac-company" key={w.id}>
                  <div className="ac-company-top">
                    <div className="ac-company-name"><span><Building2 size={20}/></span><div><strong>{w.company}</strong><small>{w.levels.length} approval levels · {w.signatures.length} voucher signature fields</small></div></div>
                    <div className="ac-company-actions">
                      <em className={w.enabled ? "enabled" : "disabled"}>{w.enabled ? "Enabled" : "Disabled"}</em>
                      <button className="ac-outline" onClick={() => openEditor(w, "approvals")}><Pencil size={14}/> Configure</button>
                    </div>
                  </div>
                  <div className="ac-preview">
                    <div><b>Approvals:</b> {w.levels.length ? w.levels.map(x => x.name).join(" → ") : "Not configured"}</div>
                    <div><b>Voucher signatures:</b> {w.signatures.length ? w.signatures.map(x => x.label).join(" · ") : "Not configured"}</div>
                  </div>
                </article>
              ))}
              {!filtered.length && <div className="ac-empty">No companies found.</div>}
            </div>
          </section>
        </main>
      </div>

      {addCompanyOpen && (
        <div className="ac-overlay">
          <section className="ac-small-modal">
            <div className="ac-modal-heading"><div><small>NEW COMPANY</small><h2>Add Company Workflow</h2></div><button onClick={() => setAddCompanyOpen(false)}><X size={18}/></button></div>
            <form onSubmit={addCompany}>
              <label className="ac-field">Company name <b>*</b><input required autoFocus value={newCompanyName} onChange={e => setNewCompanyName(e.target.value)} placeholder="Enter company name"/></label>
              <div className="ac-modal-actions"><button type="button" className="ac-secondary" onClick={() => setAddCompanyOpen(false)}>Cancel</button><button className="ac-primary"><Plus size={15}/> Add & Configure</button></div>
            </form>
          </section>
        </div>
      )}

      {editorOpen && selected && (
        <div className="ac-overlay">
          <section className="ac-editor">
            <div className="ac-modal-heading">
              <div><small>COMPANY CONFIGURATION</small><h2>{selected.company}</h2></div>
              <button onClick={() => setEditorOpen(false)} aria-label="Close"><X size={19}/></button>
            </div>

            <div className="ac-tabs">
              <button className={activeTab === "approvals" ? "selected" : ""} onClick={() => {setActiveTab("approvals");setLevelFormOpen(false);setSignatureFormOpen(false);}}><ShieldCheck size={16}/> Approval Hierarchy</button>
              <button className={activeTab === "signatures" ? "selected" : ""} onClick={() => {setActiveTab("signatures");setLevelFormOpen(false);setSignatureFormOpen(false);}}><FileSignature size={16}/> Voucher Signatures</button>
            </div>

            {activeTab === "approvals" && (
              <>
                <div className="ac-enabled-row"><div><strong>Workflow status</strong><p>Enable or disable this company's approval workflow.</p></div><label className="ac-switch"><input type="checkbox" checked={workflowEnabled} onChange={e => setWorkflowEnabled(e.target.checked)}/><span/></label></div>
                <div className="ac-section-heading"><div><h3>Approval Levels</h3></div><button className="ac-outline" onClick={startNewLevel}><Plus size={15}/> Add Approval Level</button></div>
                <div className="ac-list">
                  {draftLevels.map((item, index) => (
                    <div className="ac-row" key={item.id}>
                      <GripVertical size={16} className="ac-muted"/>
                      <b className="ac-number">{index + 1}</b>
                      <div className="ac-row-content"><strong>{item.name}</strong><span>{item.role} · {item.required ? "Required" : "Optional"}</span><small>Amount: Rs. {Number(item.min || 0).toLocaleString()} – {item.max ? `Rs. ${Number(item.max).toLocaleString()}` : "No upper limit"}</small></div>
                      <div className="ac-row-actions"><button disabled={index === 0} onClick={() => moveLevel(index,-1)} title="Move up"><ArrowUp size={14}/></button><button disabled={index === draftLevels.length - 1} onClick={() => moveLevel(index,1)} title="Move down"><ArrowDown size={14}/></button><button onClick={() => editLevel(item)} title="Edit"><Pencil size={14}/></button><button className="danger" onClick={() => setDraftLevels(old => old.filter(x => x.id !== item.id))} title="Delete"><Trash2 size={14}/></button></div>
                    </div>
                  ))}
                  {!draftLevels.length && <div className="ac-empty">No approval levels added yet.</div>}
                </div>
                {levelFormOpen && (
                  <form className="ac-form-panel" onSubmit={saveLevel}>
                    <div className="ac-form-title"><h3>{editingLevelId ? "Edit Approval Level" : "Add Approval Level"}</h3><button type="button" onClick={() => setLevelFormOpen(false)}><X size={16}/></button></div>
                    <div className="ac-form-grid">
                      <label>Level name <b>*</b><input required value={levelName} onChange={e => setLevelName(e.target.value)} placeholder="e.g. Department Head Approval"/></label>
                      <label>Approver role <b>*</b><select value={levelRole} onChange={e => setLevelRole(e.target.value)}>{approverRoles.map(r => <option key={r}>{r}</option>)}</select></label>
                      <label>Minimum request amount (LKR)<input type="number" min="0" step="0.01" value={minAmount} onChange={e => setMinAmount(e.target.value)}/></label>
                      <label>Maximum request amount (LKR)<input type="number" min="0" step="0.01" value={maxAmount} onChange={e => setMaxAmount(e.target.value)} placeholder="No upper limit"/></label>
                    </div>
                    <label className="ac-checkbox"><input type="checkbox" checked={levelRequired} onChange={e => setLevelRequired(e.target.checked)}/> This approval is required</label>
                    <div className="ac-form-actions"><button type="button" className="ac-secondary" onClick={() => setLevelFormOpen(false)}>Cancel</button><button className="ac-primary"><Save size={14}/> Save Level</button></div>
                  </form>
                )}
              </>
            )}

            {activeTab === "signatures" && (
              <>
                <div className="ac-section-heading">
                  <div><h3>Voucher Signature Fields</h3></div>
                  <button className="ac-outline" onClick={startNewSignature}><Plus size={15}/> Add Signature Field</button>
                </div>
                <div className="ac-signature-preview">
                  {draftSignatures.map((item, index) => (
                    <div className="ac-signature-row" key={item.id}>
                      <GripVertical size={16} className="ac-muted"/>
                      <b className="ac-number">{index + 1}</b>
                      <div className="ac-row-content"><strong>{item.label}</strong><span>{item.role} · {item.required ? "Required" : "Optional"}</span><small>{item.showEmployeeNo ? "Show employee number" : "Signature only"}</small></div>
                      <div className="ac-row-actions"><button disabled={index === 0} onClick={() => moveSignature(index,-1)} title="Move up"><ArrowUp size={14}/></button><button disabled={index === draftSignatures.length - 1} onClick={() => moveSignature(index,1)} title="Move down"><ArrowDown size={14}/></button><button onClick={() => editSignature(item)} title="Edit"><Pencil size={14}/></button><button className="danger" onClick={() => setDraftSignatures(old => old.filter(x => x.id !== item.id))} title="Delete"><Trash2 size={14}/></button></div>
                    </div>
                  ))}
                  {!draftSignatures.length && <div className="ac-empty">No signature fields configured. Add the fields required for this company's voucher.</div>}
                </div>
                {signatureFormOpen && (
                  <form className="ac-form-panel" onSubmit={saveSignature}>
                    <div className="ac-form-title"><h3>{editingSignatureId ? "Edit Signature Field" : "Add Signature Field"}</h3><button type="button" onClick={() => setSignatureFormOpen(false)}><X size={16}/></button></div>
                    <div className="ac-form-grid">
                      <label>Signature label <b>*</b><input required value={signatureLabel} onChange={e => setSignatureLabel(e.target.value)} placeholder="e.g. Head of Division"/></label>
                      <label>Related role <b>*</b><select value={signatureRole} onChange={e => setSignatureRole(e.target.value)}>{approverRoles.map(r => <option key={r}>{r}</option>)}</select></label>
                    </div>
                    <div className="ac-checkbox-group">
                      <label className="ac-checkbox"><input type="checkbox" checked={signatureRequired} onChange={e => setSignatureRequired(e.target.checked)}/> Signature is required</label>
                      <label className="ac-checkbox"><input type="checkbox" checked={showEmployeeNo} onChange={e => setShowEmployeeNo(e.target.checked)}/> Show employee number</label>
                    </div>
                    <div className="ac-form-actions"><button type="button" className="ac-secondary" onClick={() => setSignatureFormOpen(false)}>Cancel</button><button className="ac-primary"><Save size={14}/> Save Signature Field</button></div>
                  </form>
                )}
              </>
            )}

            <div className="ac-editor-footer">
              <button className="ac-secondary" onClick={() => setEditorOpen(false)}>Cancel</button>
              <button className="ac-primary" onClick={saveWorkflow}><Save size={15}/> Save Configuration</button>
            </div>
          </section>
        </div>
      )}

      <style jsx global>{`
        .approval-config-page{color:#183b40}
        .ac-heading{display:flex;align-items:center;justify-content:space-between;margin-bottom:22px;color:#087d7c}
        .ac-heading h1{font-size:25px;font-weight:750;color:#005461}.ac-heading p{font-size:13px;color:#788c90;margin-top:5px}
        .ac-info{background:#eff8f7;border:1px solid #d2ebe6;border-radius:9px;padding:13px 15px;margin-bottom:20px;color:#4f6c70;font-size:12px;line-height:1.6}
        .ac-card{background:white;border:1px solid #e0e9ea;border-radius:12px;padding:21px}
        .ac-toolbar{display:flex;align-items:center;justify-content:space-between;gap:15px;margin-bottom:18px}.ac-toolbar h2{font-size:16px;font-weight:750;color:#21464c}.ac-toolbar p{font-size:12px;color:#849699;margin-top:5px}
        .ac-toolbar-actions{display:flex;align-items:center;gap:10px}.ac-search{display:flex;align-items:center;gap:8px;width:min(280px,100%);border:1px solid #dce6e7;border-radius:7px;padding:0 10px;color:#829396}.ac-search input{height:38px;width:100%;border:0;outline:0;font-size:12px}
        .ac-primary,.ac-outline,.ac-secondary{display:inline-flex;align-items:center;justify-content:center;gap:7px;border-radius:7px;padding:9px 13px;font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap}
        .ac-primary{background:#087d7c;color:white;border:1px solid #087d7c}.ac-outline{background:#f5fbfa;color:#087d7c;border:1px solid #b9dcd8}.ac-secondary{background:white;color:#607579;border:1px solid #d5e1e2}
        .ac-company-list{display:flex;flex-direction:column;gap:12px}.ac-company{border:1px solid #e6eeee;border-radius:10px;padding:16px}
        .ac-company-top{display:flex;align-items:center;justify-content:space-between;gap:12px}.ac-company-name{display:flex;align-items:center;gap:12px}.ac-company-name>span{width:40px;height:40px;border-radius:9px;background:#eff8f7;color:#087d7c;display:grid;place-items:center}.ac-company-name strong{display:block;font-size:14px;color:#21464c}.ac-company-name small{display:block;font-size:11px;color:#829396;margin-top:4px}
        .ac-company-actions{display:flex;align-items:center;gap:10px}.ac-company-actions em{font-style:normal;font-size:10px;font-weight:700;padding:5px 10px;border-radius:20px;background:#e3f6ef;color:#168263}
        .ac-preview{display:flex;flex-direction:column;gap:7px;margin:13px 0 0 52px;color:#657d81;font-size:11px;line-height:1.5}.ac-preview b{color:#35575c}.ac-empty{text-align:center;padding:25px;color:#87999c;font-size:12px}
        .ac-overlay{position:fixed;inset:0;z-index:1200;background:#0b252b80;display:flex;align-items:center;justify-content:center;padding:18px}
        .ac-small-modal,.ac-editor{background:white;border-radius:14px;box-shadow:0 20px 60px #001f2633}.ac-small-modal{width:min(520px,100%);padding:24px}.ac-editor{width:min(900px,100%);max-height:94vh;overflow:auto;padding:24px}
        .ac-modal-heading{display:flex;justify-content:space-between;gap:15px;border-bottom:1px solid #e7eeee;padding-bottom:17px}.ac-modal-heading small{font-size:10px;font-weight:800;letter-spacing:.08em;color:#087d7c}.ac-modal-heading h2{font-size:19px;color:#17474d;font-weight:750;margin-top:6px}.ac-modal-heading p{font-size:11px;color:#819295;margin-top:5px}.ac-modal-heading>button{border:0;background:#f0f5f5;color:#52696c;border-radius:7px;padding:7px;height:32px;cursor:pointer}
        .ac-field{display:flex;flex-direction:column;gap:7px;margin-top:20px;font-size:12px;font-weight:650;color:#476267}.ac-field b,.ac-form-grid label b{color:#df4545}.ac-field input{height:42px;border:1px solid #d7e4e4;border-radius:7px;padding:0 11px;font-size:12px}
        .ac-modal-actions,.ac-editor-footer,.ac-form-actions{display:flex;justify-content:flex-end;gap:9px;margin-top:18px}.ac-editor-footer{border-top:1px solid #e8eeee;padding-top:16px;margin-top:22px}
        .ac-tabs{display:flex;gap:8px;border-bottom:1px solid #e5eeee;margin:17px 0 15px}.ac-tabs button{display:flex;align-items:center;gap:7px;padding:11px 14px;border:0;border-bottom:2px solid transparent;background:white;color:#6d8589;font-size:12px;font-weight:700;cursor:pointer}.ac-tabs button.selected{color:#087d7c;border-bottom-color:#087d7c}
        .ac-enabled-row{display:flex;align-items:center;justify-content:space-between;padding:10px 0 17px;border-bottom:1px solid #edf1f1}.ac-enabled-row strong{font-size:12px;color:#35575c}.ac-enabled-row p,.ac-section-heading p{font-size:11px;color:#819295;margin-top:5px}
        .ac-switch{position:relative;width:42px;height:23px}.ac-switch input{opacity:0;width:0;height:0}.ac-switch span{position:absolute;inset:0;border-radius:20px;background:#cbd7d8;cursor:pointer}.ac-switch span:before{content:"";position:absolute;width:17px;height:17px;left:3px;top:3px;background:white;border-radius:50%;transition:.2s}.ac-switch input:checked+span{background:#087d7c}.ac-switch input:checked+span:before{transform:translateX(19px)}
        .ac-section-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:19px 0 12px}.ac-section-heading h3,.ac-form-title h3{font-size:14px;font-weight:750;color:#21464c}
        .ac-list,.ac-signature-preview{display:flex;flex-direction:column;gap:8px}.ac-row,.ac-signature-row{display:flex;align-items:center;gap:10px;border:1px solid #e5eeee;border-radius:9px;padding:11px}.ac-muted{color:#9aabad}.ac-number{width:24px;height:24px;flex:0 0 24px;border-radius:50%;background:#e6f5f2;color:#087d7c;display:grid;place-items:center;font-size:10px}
        .ac-row-content{display:flex;flex:1;min-width:0;flex-direction:column;gap:4px}.ac-row-content strong{font-size:12px;color:#31565b}.ac-row-content span,.ac-row-content small{font-size:10px;color:#829396}
        .ac-row-actions{display:flex;gap:4px}.ac-row-actions button{width:29px;height:29px;border:1px solid #e1e9e9;background:white;color:#607a7e;border-radius:6px;display:grid;place-items:center;cursor:pointer}.ac-row-actions button:disabled{opacity:.3;cursor:not-allowed}.ac-row-actions button.danger{color:#c45a54;background:#fff8f7}
        .ac-form-panel{border:1px solid #cce4df;background:#f8fcfb;border-radius:10px;padding:15px;margin-top:14px}.ac-form-title{display:flex;justify-content:space-between;align-items:center;margin-bottom:13px}.ac-form-title button{border:0;background:#edf4f3;border-radius:6px;padding:6px;color:#52696c;cursor:pointer}
        .ac-form-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.ac-form-grid label{display:flex;flex-direction:column;gap:6px;font-size:11px;font-weight:650;color:#476267}.ac-form-grid input,.ac-form-grid select{height:38px;border:1px solid #d7e4e4;border-radius:7px;padding:0 10px;background:white;color:#31545a;font-size:11px;outline:none}
        .ac-checkbox,.ac-checkbox-group{display:flex;align-items:center;gap:8px;margin-top:13px;font-size:11px;color:#506b70}.ac-checkbox-group{gap:22px;flex-wrap:wrap}
        @media(max-width:720px){.ac-toolbar,.ac-toolbar-actions,.ac-section-heading{align-items:stretch;flex-direction:column}.ac-search{width:100%}.ac-company-top{align-items:flex-start;flex-direction:column}.ac-preview{margin-left:0}.ac-form-grid{grid-template-columns:1fr}.ac-row,.ac-signature-row{align-items:flex-start;flex-wrap:wrap}.ac-row-actions{margin-left:auto}.ac-tabs button{flex:1;justify-content:center;padding:10px 5px;font-size:10px}}
      `}</style>
    </div>
  );
}
