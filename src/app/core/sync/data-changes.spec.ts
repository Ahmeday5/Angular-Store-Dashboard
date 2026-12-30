import { TestBed } from '@angular/core/testing';
import { DataChanges } from './data-changes';

describe('DataChanges', () => {
  it('counts the changes to each topic', () => {
    const changes = TestBed.inject(DataChanges);
    const orders = changes.version('orders');
    changes.announce('orders');
    changes.announce('cart');
    expect(orders()).toBe(1);
  });

  it('hears what other tabs announce', async () => {
    const changes = TestBed.inject(DataChanges);
    const heard = vi.fn();
    changes.fromOtherTabs('orders').subscribe(heard);
    changes.announce('orders', { id: 'mine' });
    const otherTab = new BroadcastChannel('halden');
    otherTab.postMessage({ topic: 'orders', detail: { id: 'theirs' } });
    await vi.waitFor(() => expect(heard).toHaveBeenCalled());
    otherTab.close();
    expect(heard.mock.calls).toEqual([[{ id: 'theirs' }]]);
    expect(changes.version('orders')()).toBe(2);
  });
});
