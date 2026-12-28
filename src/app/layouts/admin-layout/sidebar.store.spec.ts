import { TestBed } from '@angular/core/testing';
import { SIDEBAR_WIDTH, SidebarStore } from './sidebar.store';

function reload(): SidebarStore {
  TestBed.resetTestingModule();
  return TestBed.inject(SidebarStore);
}

describe('SidebarStore', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the width within its limits', () => {
    const store = reload();
    store.resizeTo(5000);
    expect(store.width()).toBe(SIDEBAR_WIDTH.max);
    store.resizeTo(SIDEBAR_WIDTH.collapseBelow);
    expect(store.width()).toBe(SIDEBAR_WIDTH.min);
    expect(store.collapsed()).toBe(false);
  });

  it('collapses when dragged very narrow, and expands to the last width', () => {
    const store = reload();
    store.resizeTo(320);
    store.save();
    for (const width of [250, 180, 40]) store.resizeTo(width);
    store.save();
    expect(store.collapsed()).toBe(true);
    store.toggle();
    expect(store.collapsed()).toBe(false);
    expect(store.width()).toBe(320);
  });

  it('remembers the size, and ignores a stored width that is not a number', () => {
    const store = reload();
    store.resizeTo(300);
    store.save();
    store.toggle();
    expect(reload().width()).toBe(300);
    expect(reload().collapsed()).toBe(true);

    localStorage.setItem('halden.sidebar-width', 'wide');
    expect(reload().width()).toBe(SIDEBAR_WIDTH.default);
  });
});
