import type { TransactionData } from '../transaction.types';
import { normalizeIban } from '../../shared/util/normalizeIban';

// -- Public interfaces --------------------------------------------------------

export interface CamtAccountResult {
  iban: string;
  bankAccountId: number | undefined;
  transactions: TransactionData[];
}

export interface CamtParseResult {
  accounts: CamtAccountResult[];
}

export interface CamtBankAccount {
  id: number;
  accountNo: string;
  accountType: string;
  name: string;
}

export interface CamtParserInput {
  file: File;
  bankAccounts: CamtBankAccount[];
  startDate: string;
  endDate: string;
}

// -- Internal types -----------------------------------------------------------

interface RawEntry {
  iban: string;
  bankRef: string;
  amount: number;
  cdtDbtInd: string;
  valueDate: string;
  description: string;
  transferAccountId: number | undefined;
}

// -- Zip extraction -----------------------------------------------------------

export async function parseCamt053Zip(input: CamtParserInput): Promise<CamtParseResult> {
  const JSZip = (await import('jszip')).default;
  const zip = await JSZip.loadAsync(input.file);

  const xmlStrings: string[] = [];
  for (const [filename, file] of Object.entries(zip.files)) {
    if (file.dir) {
      continue;
    }
    if (!filename.toLowerCase().endsWith('.xml')) {
      continue;
    }
    const content = await file.async('string');
    xmlStrings.push(content);
  }

  return parseCamt053Xml(xmlStrings, input.bankAccounts, input.startDate, input.endDate);
}

// -- XML parsing --------------------------------------------------------------

export function parseCamt053Xml(
  xmlStrings: string[],
  bankAccounts: CamtBankAccount[],
  startDate: string,
  endDate: string,
): CamtParseResult {
  const statementsByIban = new Map<
    string,
    { account: CamtBankAccount | undefined; entriesByRef: Map<string, RawEntry> }
  >();

  for (const xml of xmlStrings) {
    const doc = new DOMParser().parseFromString(xml, 'text/xml');
    const statements = doc.getElementsByTagName('Stmt');

    for (let s = 0; s < statements.length; s++) {
      const stmt = statements[s];
      const iban = getTextContent(stmt, 'Acct>Id>IBAN') ?? '';

      const statement = statementsByIban.get(iban) ?? {
        account: findAccountByIban(bankAccounts, iban),
        entriesByRef: new Map<string, RawEntry>(),
      };
      statementsByIban.set(iban, statement);

      const entries = stmt.getElementsByTagName('Ntry');
      for (let e = 0; e < entries.length; e++) {
        const ntry = entries[e];
        const bankRef = getTextContent(ntry, 'AcctSvcrRef') ?? '';

        // Deduplicate by AcctSvcrRef
        if (statement.entriesByRef.has(bankRef)) {
          continue;
        }

        const amountStr = getTextContent(ntry, 'Amt') ?? '0';
        const cdtDbtInd = getTextContent(ntry, 'CdtDbtInd') ?? '';
        const valueDate = getDirectChildTextContent(ntry, 'ValDt', 'Dt') ?? '';
        const transferAccount = findTransferAccount(ntry, cdtDbtInd, bankAccounts);
        const description = transferAccount
          ? transferDescription(ntry, cdtDbtInd, transferAccount)
          : extractDescription(ntry);

        statement.entriesByRef.set(bankRef, {
          iban,
          bankRef,
          amount: amountToCents(amountStr),
          cdtDbtInd,
          valueDate,
          description,
          transferAccountId: transferAccount?.id,
        });
      }
    }
  }

  const start = new Date(startDate + 'T00:00:00');
  const end = new Date(endDate + 'T23:59:59');

  const accounts: CamtAccountResult[] = [];
  for (const [iban, { account, entriesByRef }] of statementsByIban) {
    const status = account?.accountType === 'credit_card' ? 'unpaid' : 'paid';

    const transactions: TransactionData[] = [];
    for (const entry of entriesByRef.values()) {
      const isDebit = entry.cdtDbtInd === 'DBIT';
      const txDate = new Date(entry.valueDate + 'T12:00:00');
      const outsidePeriod = txDate < start || txDate > end;

      const transaction: TransactionData = {
        bank_ref: entry.bankRef,
        bank_account_id: account?.id,
        transaction_date: entry.valueDate,
        withdrawal_amount: isDebit ? entry.amount : 0,
        deposit_amount: isDebit ? 0 : entry.amount,
        description: entry.description,
        transfer_account_id: entry.transferAccountId,
        status,
        camt_imported: true,
      };

      if (outsidePeriod) {
        transaction.deleted = true;
      }

      transactions.push(transaction);
    }

    accounts.push({
      iban,
      bankAccountId: account?.id,
      transactions,
    });
  }

  return { accounts };
}

// -- Account matching ---------------------------------------------------------

function findAccountByIban(
  bankAccounts: CamtBankAccount[],
  iban: string,
): CamtBankAccount | undefined {
  const normalizedIban = normalizeIban(iban);
  return bankAccounts.find((ba) => normalizeIban(ba.accountNo) === normalizedIban);
}

// -- Amount conversion --------------------------------------------------------

function amountToCents(amountStr: string): number {
  const num = parseFloat(amountStr);
  return Math.round(num * 100);
}

// -- Description extraction ---------------------------------------------------

function extractDescription(ntry: Element): string {
  const addtlNtryInf = getTextContent(ntry, 'AddtlNtryInf') ?? '';

  // BEA/GEA card payment pattern
  if (addtlNtryInf.startsWith('BEA') || addtlNtryInf.startsWith('GEA')) {
    return extractBeaGeaDescription(addtlNtryInf);
  }

  // SEPA pattern: check for TxDtls with structured party names
  const txDtls = ntry.getElementsByTagName('TxDtls');
  if (txDtls.length > 0) {
    const creditorName = getTextContent(txDtls[0], 'Cdtr>Nm');
    if (creditorName) {
      return creditorName;
    }

    const debtorName = getTextContent(txDtls[0], 'Dbtr>Nm');
    if (debtorName) {
      return debtorName;
    }
  }

  // Fallback: extract /NAME/ from AddtlNtryInf
  if (addtlNtryInf.includes('/NAME/')) {
    return extractNameFromAddtlNtryInf(addtlNtryInf);
  }

  // Best effort: full AddtlNtryInf trimmed
  return addtlNtryInf.trim();
}

// -- Transfers between own accounts --------------------------------------------

// The other side of the entry, when it is one of our own accounts. A batch entry
// (several TxDtls) bundles payments to different parties, so it is never a transfer.
function findTransferAccount(
  ntry: Element,
  cdtDbtInd: string,
  bankAccounts: CamtBankAccount[],
): CamtBankAccount | undefined {
  if (ntry.getElementsByTagName('TxDtls').length !== 1) {
    return undefined;
  }

  const counterpartyPath = cdtDbtInd === 'DBIT' ? 'CdtrAcct>Id>IBAN' : 'DbtrAcct>Id>IBAN';
  const counterpartyIban = getTextContent(ntry, counterpartyPath);
  return counterpartyIban ? findAccountByIban(bankAccounts, counterpartyIban) : undefined;
}

// The bank names the other side of a transfer inconsistently: its own nickname for the
// receiving account, but the holder's name for the sender. So name it by its Everycent name.
function transferDescription(
  ntry: Element,
  cdtDbtInd: string,
  transferAccount: CamtBankAccount,
): string {
  const direction = cdtDbtInd === 'DBIT' ? 'to' : 'from';
  const remittanceInfo = getTextContent(ntry, 'RmtInf>Ustrd');
  const description = `Transfer ${direction} ${transferAccount.name}`;
  return remittanceInfo ? `${description} - ${remittanceInfo}` : description;
}

function extractBeaGeaDescription(info: string): string {
  // Split on 2+ consecutive spaces, take second segment
  const segments = info.split(/\s{2,}/);
  if (segments.length >= 2) {
    return segments[1].trim();
  }
  return info.trim();
}

function extractNameFromAddtlNtryInf(info: string): string {
  const nameMatch = info.match(/\/NAME\/([^/]*)/);
  if (nameMatch) {
    return nameMatch[1].trim();
  }
  return info.trim();
}

// -- XML helpers --------------------------------------------------------------

/**
 * Walks a `>` separated path (e.g. `Acct>Id>IBAN`) starting from the given element
 * and returns the text content of the final node.
 */
function getTextContent(parent: Element, path: string): string | undefined {
  const parts = path.split('>');
  let current: Element | null = parent;

  for (const tag of parts) {
    if (!current) {
      return undefined;
    }
    const children: HTMLCollectionOf<Element> = current.getElementsByTagName(tag);
    if (children.length === 0) {
      return undefined;
    }
    current = children[0];
  }

  return current?.textContent?.trim() ?? undefined;
}

/**
 * Gets the text content of a nested child, but only looking at direct children
 * of the parent for the first tag, then walking down.
 * Used for ValDt>Dt to avoid grabbing BookgDt>Dt (or vice versa) via deep search.
 */
function getDirectChildTextContent(
  parent: Element,
  firstTag: string,
  ...rest: string[]
): string | undefined {
  // Find direct child with firstTag
  let target: Element | null = null;
  for (let i = 0; i < parent.children.length; i++) {
    if (parent.children[i].tagName === firstTag || parent.children[i].localName === firstTag) {
      target = parent.children[i];
      break;
    }
  }
  if (!target) {
    return undefined;
  }

  for (const tag of rest) {
    if (!target) {
      return undefined;
    }
    const children: HTMLCollectionOf<Element> = target.getElementsByTagName(tag);
    if (children.length === 0) {
      return undefined;
    }
    target = children[0];
  }

  return target?.textContent?.trim() ?? undefined;
}
