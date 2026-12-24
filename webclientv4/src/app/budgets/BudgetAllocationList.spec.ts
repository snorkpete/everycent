import { describe, it, expect, vi, beforeEach } from 'vitest';
import { nextTick, reactive } from 'vue';
import { mount, type DOMWrapper, type VueWrapper } from '@vue/test-utils';
import { setActivePinia, createPinia } from 'pinia';
import PrimeVue from 'primevue/config';
import BudgetAllocationList from './BudgetAllocationList.vue';
import AllocationTransactionsDialog from '../shared/AllocationTransactionsDialog.vue';
import EcMoneyDisplay from '../shared/form/money-field/EcMoneyDisplay.vue';
import type { BudgetDetailData } from './budget.types';
import type { AllocationCategoryData } from '../allocation-categories/allocationCategory.types';
import type { AllocationData } from '../transactions/transaction.types';
import { getTooltipValue } from '../../test/tooltip-helper';

import { DialogStub } from '../../test/stubs';
import { buildAllocationCategory } from '../../test/factories';

// Selectors
const CATEGORY_HEADER = (id: number) => `[data-testid="category-header-${id}"]`;
const ALLOCATION_ROW = '[data-testid="allocation-row"]';
const TOTAL_ROW = '[data-testid="total-row"]';
const SHOW_TRANSACTIONS_BTN = '[data-testid="show-transactions-btn"]';
const ADD_ALLOCATION_BTN = (id: number) => `[data-testid="add-allocation-btn-${id}"]`;
const ADD_ALLOCATION_ROW = (id: number) => `[data-testid="add-allocation-row-${id}"]`;
const DELETE_BTN = '[data-testid="allocation-delete-btn"]';
const UNDO_DELETE_BTN = '[data-testid="allocation-restore-btn"]';
const NAME_INPUT = '[data-testid="allocation-name-input"]';
const CLASS_SELECT = '[data-testid="allocation-class-select"]';
const FIXED_CHECKBOX = '[data-testid="allocation-fixed-checkbox"]';
const WEEKLY_CHECKBOX = '[data-testid="allocation-weekly-checkbox"]';
const WEEKLY_DISPLAY = '[data-testid="allocation-weekly-display"]';
const COMMENT_INPUT = '[data-testid="allocation-comment-input"]';
const VARIABLE_ONLY_TOGGLE = '[data-testid="variable-only-toggle"]';
const FIXED_SUBTOTAL = (id: number) => `[data-testid="fixed-subtotal-${id}"]`;

const categories: AllocationCategoryData[] = [
  buildAllocationCategory({ id: 10, name: 'Essentials' }),
  buildAllocationCategory({ id: 20, name: 'Lifestyle' }),
];

function buildAllocations(): AllocationData[] {
  return [
    {
      id: 1,
      name: 'Groceries',
      amount: 50000,
      spent: 30000,
      allocation_category_id: 10,
      allocation_class: 'need',
      is_fixed_amount: false,
      is_cumulative: true,
      comment: 'Weekly shop',
      budget_id: 100,
    },
    {
      id: 2,
      name: 'Rent',
      amount: 100000,
      spent: 100000,
      allocation_category_id: 10,
      allocation_class: 'need',
      is_fixed_amount: true,
      comment: '',
      budget_id: 100,
    },
    {
      id: 3,
      name: 'Entertainment',
      amount: 20000,
      spent: 25000,
      allocation_category_id: 20,
      allocation_class: 'want',
      is_fixed_amount: false,
      comment: 'Movies etc',
      budget_id: 100,
    },
  ];
}

function buildBudget(): BudgetDetailData {
  return {
    id: 100,
    name: 'Test Budget',
    incomes: [
      { id: 1, name: 'Salary', amount: 200000 },
      { id: 2, name: 'Freelance', amount: 50000 },
    ],
    allocations: buildAllocations(),
  };
}

const mockStore = reactive({
  budget: buildBudget() as BudgetDetailData | null,
  allocationCategories: categories,
  isEditMode: false,
  loading: false,
  error: null as string | null,
  fetch: vi.fn(),
  save: vi.fn(),
  enterEditMode: vi.fn(),
  exitEditMode: vi.fn(),
  cancelEdit: vi.fn(),
  addAllocation(allocation: AllocationData) {
    if (!this.budget) {
      return;
    }
    this.budget.allocations.push(allocation);
  },
});

vi.mock('./budgetStore', () => ({
  useBudgetStore: () => mockStore,
}));

vi.mock('./budgetApi', () => ({
  budgetApi: {
    getTransactionsForAllocation: vi.fn().mockResolvedValue([]),
  },
}));

function createWrapper(): VueWrapper {
  return mount(BudgetAllocationList, {
    global: {
      plugins: [PrimeVue, createPinia()],
      stubs: { Dialog: DialogStub },
    },
  });
}

async function createWrapperWithFixedCollapsed(): Promise<VueWrapper> {
  const fixedCollapsedWrapper = createWrapper();
  await fixedCollapsedWrapper.find(VARIABLE_ONLY_TOGGLE).trigger('click');
  await nextTick();
  return fixedCollapsedWrapper;
}

// In default mode (all allocations visible), rows are sorted alphabetically
// within each category. So for Essentials: Groceries, then Rent.
// Row order: [0] Groceries, [1] Rent, [2] Entertainment
function findRowByName(wrapper: VueWrapper, name: string): DOMWrapper<Element> {
  const row = wrapper.findAll(ALLOCATION_ROW).find((r) => {
    // Check text content (view mode) and input values (edit mode)
    if (r.text().includes(name)) {
      return true;
    }
    const nameInput = r.find(NAME_INPUT);
    if (nameInput.exists() && (nameInput.element as HTMLInputElement).value === name) {
      return true;
    }
    return false;
  });
  if (!row) {
    throw new Error(`No allocation row named ${name}`);
  }
  return row;
}

function storeAllocations(): AllocationData[] {
  if (!mockStore.budget) {
    throw new Error('mockStore.budget is not set');
  }
  return mockStore.budget.allocations;
}

function storeAllocationNamed(name: string): AllocationData {
  const allocation = storeAllocations().find((a) => a.name === name);
  if (!allocation) {
    throw new Error(`No allocation named ${name} in the store`);
  }
  return allocation;
}

describe('BudgetAllocationList', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
    mockStore.budget = buildBudget();
    mockStore.allocationCategories = categories;
    mockStore.isEditMode = false;
    mockStore.error = null;
  });

  describe('view mode — layout', () => {
    it('renders a category header for each allocation category', () => {
      const wrapper = createWrapper();

      expect(wrapper.find(CATEGORY_HEADER(10)).exists()).toBe(true);
      expect(wrapper.find(CATEGORY_HEADER(20)).exists()).toBe(true);
    });

    it('renders category name in the header', () => {
      const wrapper = createWrapper();

      const header = wrapper.find(CATEGORY_HEADER(10));
      expect(header.text()).toContain('Essentials');
    });

    it('renders allocation rows grouped by category', () => {
      const wrapper = createWrapper();

      const rows = wrapper.findAll(ALLOCATION_ROW);
      expect(rows).toHaveLength(3);
    });

    it('renders total footer row', () => {
      const wrapper = createWrapper();

      expect(wrapper.find(TOTAL_ROW).exists()).toBe(true);
    });

    it('renders eight columns in view mode (no action column)', () => {
      const wrapper = createWrapper();

      const headerCells = wrapper.findAll('thead tr:last-child th');
      expect(headerCells).toHaveLength(8);
    });
  });

  describe('view mode — allocation data display', () => {
    it('shows allocation name', () => {
      const wrapper = createWrapper();

      const groceriesRow = findRowByName(wrapper, 'Groceries');
      expect(groceriesRow).toBeDefined();
    });

    it('shows allocation amount in dollars', () => {
      const wrapper = createWrapper();

      const groceriesRow = findRowByName(wrapper, 'Groceries');
      expect(groceriesRow.text()).toContain('500.00');
    });

    it('shows allocation spent in dollars', () => {
      const wrapper = createWrapper();

      const groceriesRow = findRowByName(wrapper, 'Groceries');
      expect(groceriesRow.text()).toContain('300.00');
    });

    it('shows allocation remaining (amount - spent)', () => {
      const wrapper = createWrapper();

      const groceriesRow = findRowByName(wrapper, 'Groceries');
      expect(groceriesRow.text()).toContain('200.00');
    });

    it('shows allocation class title-cased', () => {
      const wrapper = createWrapper();

      const groceriesRow = findRowByName(wrapper, 'Groceries');
      expect(groceriesRow.text()).toContain('Need');
    });

    it('shows "Yes" for fixed amount allocations', () => {
      const wrapper = createWrapper();

      const rentRow = findRowByName(wrapper, 'Rent');
      expect(rentRow.text()).toContain('Yes');
    });

    it('shows "Yes" in the Weekly column for allocations tracked weekly', () => {
      const wrapper = createWrapper();

      const groceriesRow = findRowByName(wrapper, 'Groceries');
      expect(groceriesRow.find(WEEKLY_DISPLAY).text()).toBe('Yes');
    });

    it('shows "No" in the Weekly column for allocations not tracked weekly', () => {
      const wrapper = createWrapper();

      const rentRow = findRowByName(wrapper, 'Rent');
      expect(rentRow.find(WEEKLY_DISPLAY).text()).toBe('No');
    });

    it('shows "No" for non-fixed amount allocations', () => {
      const wrapper = createWrapper();

      const groceriesRow = findRowByName(wrapper, 'Groceries');
      expect(groceriesRow.text()).toContain('No');
    });

    it('shows allocation comment', () => {
      const wrapper = createWrapper();

      const groceriesRow = findRowByName(wrapper, 'Groceries');
      expect(groceriesRow.text()).toContain('Weekly shop');
    });
  });

  describe('view mode — remaining uses EcMoneyDisplay with balance highlight', () => {
    it('passes remaining value to EcMoneyDisplay', () => {
      const wrapper = createWrapper();

      // Groceries: amount 500, spent 300 → remaining 200 (20000 cents)
      const groceriesRow = findRowByName(wrapper, 'Groceries');
      const remainingDisplay = groceriesRow.findAll('td')[3].findComponent(EcMoneyDisplay);
      expect(remainingDisplay.props('modelValue')).toBe(20000);
    });

    it('uses balance highlight mode for remaining', () => {
      const wrapper = createWrapper();

      const groceriesRow = findRowByName(wrapper, 'Groceries');
      const remainingDisplay = groceriesRow.findAll('td')[3].findComponent(EcMoneyDisplay);
      expect(remainingDisplay.props('highlightMode')).toBe('balance');
    });

    it('uses none highlight mode for amount and spent columns', () => {
      const wrapper = createWrapper();

      const groceriesRow = findRowByName(wrapper, 'Groceries');
      const amountDisplay = groceriesRow.findAll('td')[1].findComponent(EcMoneyDisplay);
      const spentDisplay = groceriesRow.findAll('td')[2].findComponent(EcMoneyDisplay);
      expect(amountDisplay.props('highlightMode')).toBe('none');
      expect(spentDisplay.props('highlightMode')).toBe('none');
    });
  });

  describe('view mode — eye icon', () => {
    it('renders an eye icon button on each allocation row', () => {
      const wrapper = createWrapper();

      const buttons = wrapper.findAll(SHOW_TRANSACTIONS_BTN);
      expect(buttons).toHaveLength(3);
    });

    it('has a title attribute on the eye button', () => {
      const wrapper = createWrapper();

      const button = wrapper.find(SHOW_TRANSACTIONS_BTN);
      expect(getTooltipValue(button)).toBe('Show transactions for this allocation');
    });

    it('opens the transactions dialog when eye icon is clicked', async () => {
      const wrapper = createWrapper();

      // Click the eye button on the Rent row
      const rentRow = findRowByName(wrapper, 'Rent');
      const eyeBtn = rentRow.find(SHOW_TRANSACTIONS_BTN);
      await eyeBtn.trigger('click');

      const dialog = wrapper.findComponent(AllocationTransactionsDialog);
      expect(dialog.props('visible')).toBe(true);
      expect(dialog.props('allocationId')).toBe(2);
      expect(dialog.props('allocationName')).toBe('Rent');
    });
  });

  describe('view mode — category subtotals', () => {
    it('shows category amount subtotal', () => {
      const wrapper = createWrapper();
      // Essentials: Groceries 500 + Rent 1000 = 1500.00
      const expectedCategoryAmount = '1,500.00';

      const header = wrapper.find(CATEGORY_HEADER(10));
      const amountCell = header.findAll('td')[1];
      expect(amountCell.text()).toBe(expectedCategoryAmount);
    });

    it('shows category spent subtotal', () => {
      const wrapper = createWrapper();
      // Essentials: Groceries 300 + Rent 1000 = 1300.00
      const expectedCategorySpent = '1,300.00';

      const header = wrapper.find(CATEGORY_HEADER(10));
      const spentCell = header.findAll('td')[2];
      expect(spentCell.text()).toBe(expectedCategorySpent);
    });

    it('shows category remaining subtotal', () => {
      const wrapper = createWrapper();
      // Essentials: 1500 - 1300 = 200.00
      const expectedCategoryRemaining = '200.00';

      const header = wrapper.find(CATEGORY_HEADER(10));
      const remainingCell = header.findAll('td')[3];
      expect(remainingCell.text()).toBe(expectedCategoryRemaining);
    });
  });

  describe('view mode — grand total footer', () => {
    it('shows total amount across all allocations', () => {
      const wrapper = createWrapper();
      // 500 + 1000 + 200 = 1700.00
      const expectedTotal = '1,700.00';

      const footer = wrapper.find(TOTAL_ROW);
      const amountCell = footer.findAll('th')[1];
      expect(amountCell.text()).toBe(expectedTotal);
    });

    it('shows total spent across all allocations', () => {
      const wrapper = createWrapper();
      // 300 + 1000 + 250 = 1550.00
      const expectedTotal = '1,550.00';

      const footer = wrapper.find(TOTAL_ROW);
      const spentCell = footer.findAll('th')[2];
      expect(spentCell.text()).toBe(expectedTotal);
    });

    it('shows total remaining across all allocations', () => {
      const wrapper = createWrapper();
      // 1700 - 1550 = 150.00
      const expectedTotal = '150.00';

      const footer = wrapper.find(TOTAL_ROW);
      const remainingCell = footer.findAll('th')[3];
      expect(remainingCell.text()).toBe(expectedTotal);
    });
  });

  describe('edit mode — inputs', () => {
    beforeEach(() => {
      mockStore.isEditMode = true;
    });

    it('renders nine columns in edit mode (includes action column)', async () => {
      const wrapper = createWrapper();
      await nextTick();

      const headerCells = wrapper.findAll('thead tr:last-child th');
      expect(headerCells).toHaveLength(9);
    });

    it('shows name as text input for adjustable allocations', async () => {
      const wrapper = createWrapper();
      await nextTick();

      const groceriesRow = findRowByName(wrapper, 'Groceries');
      const input = groceriesRow.find(NAME_INPUT);
      expect(input.exists()).toBe(true);
      expect((input.element as HTMLInputElement).value).toBe('Groceries');
    });

    it('shows class as select dropdown', async () => {
      const wrapper = createWrapper();
      await nextTick();

      const select = wrapper.find(CLASS_SELECT);
      expect(select.exists()).toBe(true);
    });

    it('shows class dropdown with Want, Need, Savings options', async () => {
      const wrapper = createWrapper();
      await nextTick();

      const firstRow = wrapper.findAll(ALLOCATION_ROW)[0];
      const options = firstRow.findAll(`${CLASS_SELECT} option`);
      const optionTexts = options.map((o) => o.text().trim());
      expect(optionTexts).toEqual(['Want', 'Need', 'Savings', 'Bookkeeping']);
    });

    it('shows fixed amount as checkbox', async () => {
      const wrapper = createWrapper();
      await nextTick();

      const checkbox = wrapper.find(FIXED_CHECKBOX);
      expect(checkbox.exists()).toBe(true);
    });

    it('shows weekly tracking as a checkbox that updates the allocation', async () => {
      const wrapper = createWrapper();
      await nextTick();

      const rentRow = findRowByName(wrapper, 'Rent');
      await rentRow.find(WEEKLY_CHECKBOX).setValue(true);

      const rent = storeAllocationNamed('Rent');
      expect(rent.is_cumulative).toBe(true);
    });

    it('shows comment as text input', async () => {
      const wrapper = createWrapper();
      await nextTick();

      const input = wrapper.find(COMMENT_INPUT);
      expect(input.exists()).toBe(true);
    });

    it('shows spent as read-only even in edit mode', async () => {
      const wrapper = createWrapper();
      await nextTick();

      const groceriesRow = findRowByName(wrapper, 'Groceries');
      const spentCell = groceriesRow.findAll('td')[2];
      expect(spentCell.find('input').exists()).toBe(false);
      expect(spentCell.text()).toContain('300.00');
    });

    it('shows remaining as read-only even in edit mode', async () => {
      const wrapper = createWrapper();
      await nextTick();

      const groceriesRow = findRowByName(wrapper, 'Groceries');
      const remainingCell = groceriesRow.findAll('td')[3];
      expect(remainingCell.find('input').exists()).toBe(false);
      expect(remainingCell.text()).toContain('200.00');
    });
  });

  describe('edit mode — delete', () => {
    beforeEach(() => {
      mockStore.isEditMode = true;
    });

    it('shows a delete button per row', async () => {
      const wrapper = createWrapper();
      await nextTick();

      const buttons = wrapper.findAll(DELETE_BTN);
      expect(buttons).toHaveLength(3);
    });

    it('delete button has a title attribute', async () => {
      const wrapper = createWrapper();
      await nextTick();

      const button = wrapper.find(DELETE_BTN);
      expect(getTooltipValue(button)).toBe('Delete this allocation');
    });

    it('toggles deleted flag when delete button is clicked', async () => {
      const wrapper = createWrapper();
      await nextTick();

      // Find the delete button in Groceries row specifically
      const groceriesRow = findRowByName(wrapper, 'Groceries');
      const deleteBtn = groceriesRow.find(DELETE_BTN);
      await deleteBtn.trigger('click');

      expect(storeAllocations()[0].deleted).toBe(true);
    });

    it('shows undo icon when allocation is deleted', async () => {
      storeAllocations()[0].deleted = true;
      const wrapper = createWrapper();
      await nextTick();

      const undoBtn = wrapper.find(UNDO_DELETE_BTN);
      expect(undoBtn.exists()).toBe(true);
      expect(getTooltipValue(undoBtn)).toBe('Restore this deleted allocation');
    });

    it('applies deleted-row class to deleted allocations', async () => {
      storeAllocations()[0].deleted = true;
      const wrapper = createWrapper();
      await nextTick();

      // Groceries is adjustable, so it's in the adjustable rows section
      const groceriesRow = findRowByName(wrapper, 'Groceries');
      expect(groceriesRow.classes()).toContain('ec-deleted');
    });

    it('excludes deleted allocations from category subtotals', async () => {
      storeAllocations()[0].deleted = true;
      const wrapper = createWrapper();
      await nextTick();
      // Essentials with Groceries deleted: only Rent remains → 1,000.00
      const expectedAmount = '1,000.00';

      const header = wrapper.find(CATEGORY_HEADER(10));
      const amountCell = header.findAll('td')[1];
      expect(amountCell.text()).toBe(expectedAmount);
    });

    it('excludes deleted allocations from grand totals', async () => {
      storeAllocations()[0].deleted = true;
      const wrapper = createWrapper();
      await nextTick();
      // Without Groceries: Rent 1000 + Entertainment 200 = 1200.00
      const expectedTotal = '1,200.00';

      const footer = wrapper.find(TOTAL_ROW);
      const amountCell = footer.findAll('th')[1];
      expect(amountCell.text()).toBe(expectedTotal);
    });
  });

  describe('edit mode — add allocation', () => {
    beforeEach(() => {
      mockStore.isEditMode = true;
    });

    it('shows an add allocation button per category', async () => {
      const wrapper = createWrapper();
      await nextTick();

      expect(wrapper.find(ADD_ALLOCATION_BTN(10)).exists()).toBe(true);
      expect(wrapper.find(ADD_ALLOCATION_BTN(20)).exists()).toBe(true);
    });

    it('add button text includes the category name', async () => {
      const wrapper = createWrapper();
      await nextTick();

      const button = wrapper.find(ADD_ALLOCATION_BTN(10));
      expect(button.text()).toContain('Add Essentials Allocation');
    });

    it('does not show add allocation button in view mode', () => {
      mockStore.isEditMode = false;
      const wrapper = createWrapper();

      expect(wrapper.find(ADD_ALLOCATION_ROW(10)).exists()).toBe(false);
    });

    it('adds a new allocation to the store when clicked', async () => {
      const wrapper = createWrapper();
      await nextTick();
      const initialCount = storeAllocations().length;

      await wrapper.find(ADD_ALLOCATION_BTN(10)).trigger('click');

      expect(storeAllocations()).toHaveLength(initialCount + 1);
    });

    it('new allocation has correct defaults', async () => {
      const wrapper = createWrapper();
      await nextTick();

      await wrapper.find(ADD_ALLOCATION_BTN(10)).trigger('click');

      const newAllocation = storeAllocations()[storeAllocations().length - 1];
      expect(newAllocation.id).toBe(0);
      expect(newAllocation.name).toBe('');
      expect(newAllocation.amount).toBe(0);
      expect(newAllocation.spent).toBe(0);
      expect(newAllocation.budget_id).toBe(100);
      expect(newAllocation.allocation_category_id).toBe(10);
    });
  });

  describe('variable-only mode', () => {
    it('shows a variable-only toggle button', () => {
      const wrapper = createWrapper();

      expect(wrapper.find(VARIABLE_ONLY_TOGGLE).exists()).toBe(true);
    });

    it('defaults to "All Allocations" label', () => {
      const wrapper = createWrapper();

      expect(wrapper.find(VARIABLE_ONLY_TOGGLE).text()).toContain('All Allocations');
    });

    it('toggles label to "Variable Only" when clicked', async () => {
      const wrapper = createWrapper();

      await wrapper.find(VARIABLE_ONLY_TOGGLE).trigger('click');
      await nextTick();

      expect(wrapper.find(VARIABLE_ONLY_TOGGLE).text()).toContain('Variable Only');
    });

    it('hides individual fixed allocations when toggle is active', async () => {
      const fixedCollapsedWrapper = await createWrapperWithFixedCollapsed();

      const rows = fixedCollapsedWrapper.findAll(ALLOCATION_ROW);
      // Rent (is_fixed_amount=true) should be hidden; Groceries + Entertainment remain
      expect(rows).toHaveLength(2);
      expect(rows.map((r) => r.text()).join()).not.toContain('Rent');
    });

    it('shows a per-category "Fixed" subtotal row', async () => {
      const fixedCollapsedWrapper = await createWrapperWithFixedCollapsed();

      const fixedRow = fixedCollapsedWrapper.find(FIXED_SUBTOTAL(10));
      expect(fixedRow.exists()).toBe(true);
      // Rent is 1000.00
      expect(fixedRow.text()).toContain('1,000.00');
    });

    it('does not show per-category fixed subtotal row when no fixed allocations in that category', async () => {
      const fixedCollapsedWrapper = await createWrapperWithFixedCollapsed();

      // Lifestyle (cat 20) has no fixed allocations
      const fixedRow = fixedCollapsedWrapper.find(FIXED_SUBTOTAL(20));
      expect(fixedRow.exists()).toBe(false);
    });

    it('category totals still sum all allocations (fixed + variable)', async () => {
      const fixedCollapsedWrapper = await createWrapperWithFixedCollapsed();

      // Essentials: Groceries 500 + Rent 1000 = 1500.00
      const header = fixedCollapsedWrapper.find(CATEGORY_HEADER(10));
      const amountCell = header.findAll('td')[1];
      expect(amountCell.text()).toBe('1,500.00');
    });

    it('footer totals still reflect full budget', async () => {
      const fixedCollapsedWrapper = await createWrapperWithFixedCollapsed();

      // All: 500 + 1000 + 200 = 1700.00
      const footer = fixedCollapsedWrapper.find(TOTAL_ROW);
      const amountCell = footer.findAll('th')[1];
      expect(amountCell.text()).toBe('1,700.00');
    });

    it('shows overall fixed total row in footer', async () => {
      const fixedCollapsedWrapper = await createWrapperWithFixedCollapsed();

      const fixedTotalRow = fixedCollapsedWrapper.find('[data-testid="fixed-total-row"]');
      expect(fixedTotalRow.exists()).toBe(true);
      // Only Rent is fixed: 1000.00
      expect(fixedTotalRow.text()).toContain('1,000.00');
    });

    it('spent column is visible in variable-only mode', async () => {
      const fixedCollapsedWrapper = await createWrapperWithFixedCollapsed();

      const headerCells = fixedCollapsedWrapper.findAll('thead tr:last-child th');
      const headerTexts = headerCells.map((h) => h.text());
      expect(headerTexts).toContain('Spent');
    });

    it('new allocations can be added in variable-only mode in edit mode', async () => {
      mockStore.isEditMode = true;
      const fixedCollapsedWrapper = await createWrapperWithFixedCollapsed();
      const initialCount = storeAllocations().length;

      await fixedCollapsedWrapper.find(ADD_ALLOCATION_BTN(10)).trigger('click');

      expect(storeAllocations()).toHaveLength(initialCount + 1);
    });

    it('shows all allocations when toggle is not active (default)', () => {
      const wrapper = createWrapper();

      const rows = wrapper.findAll(ALLOCATION_ROW);
      expect(rows).toHaveLength(3);
    });

    it('does not show fixed subtotal rows when toggle is not active', () => {
      const wrapper = createWrapper();

      expect(wrapper.find(FIXED_SUBTOTAL(10)).exists()).toBe(false);
    });

    it('does not show overall fixed total row when toggle is not active', () => {
      const wrapper = createWrapper();

      expect(wrapper.find('[data-testid="fixed-total-row"]').exists()).toBe(false);
    });

    it('shows category header + fixed subtotal only when all allocations in category are fixed', async () => {
      // Make all allocations in Essentials fixed
      storeAllocations()[0].is_fixed_amount = true; // Groceries
      storeAllocations()[1].is_fixed_amount = true; // Rent (already true)
      const fixedCollapsedWrapper = await createWrapperWithFixedCollapsed();

      // No variable allocation rows for Essentials
      const rows = fixedCollapsedWrapper.findAll(ALLOCATION_ROW);
      // Only Entertainment (category 20) remains
      expect(rows).toHaveLength(1);
      expect(rows[0].text()).toContain('Entertainment');

      // But Essentials category header still exists
      expect(fixedCollapsedWrapper.find(CATEGORY_HEADER(10)).exists()).toBe(true);
      // Fixed subtotal shows
      const fixedRow = fixedCollapsedWrapper.find(FIXED_SUBTOTAL(10));
      expect(fixedRow.exists()).toBe(true);
      // 500 + 1000 = 1500.00
      expect(fixedRow.text()).toContain('1,500.00');
    });

    it('fixed subtotal row shows spent for fixed allocations', async () => {
      const fixedCollapsedWrapper = await createWrapperWithFixedCollapsed();

      const fixedRow = fixedCollapsedWrapper.find(FIXED_SUBTOTAL(10));
      // Rent spent: 1000.00
      expect(fixedRow.text()).toContain('1,000.00');
    });
  });

  describe('edge cases', () => {
    it('renders nothing when budget is null', () => {
      mockStore.budget = null;
      const wrapper = createWrapper();

      expect(wrapper.findAll(ALLOCATION_ROW)).toHaveLength(0);
    });

    it('renders empty categories with header but no allocation rows', () => {
      mockStore.budget = {
        id: 100,
        name: 'Empty',
        incomes: [],
        allocations: [],
      };
      const wrapper = createWrapper();

      expect(wrapper.find(CATEGORY_HEADER(10)).exists()).toBe(true);
      expect(wrapper.findAll(ALLOCATION_ROW)).toHaveLength(0);
    });

    it('handles allocations with undefined amounts gracefully', () => {
      mockStore.budget = {
        id: 100,
        name: 'Test',
        incomes: [],
        allocations: [{ id: 1, allocation_category_id: 10 }],
      };
      const wrapper = createWrapper();

      const row = wrapper.find(ALLOCATION_ROW);
      expect(row.exists()).toBe(true);
      expect(row.text()).toContain('0.00');
    });
  });
});
