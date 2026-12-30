import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { TranslocoService } from '@jsverse/transloco';
import { Cart } from '@contract/api';
import { API_URL } from '@core/config/api';
import { buildProduct } from '@domain/catalog/product.fixture';
import { CartStore } from './cart.store';

const CART_URL = `${API_URL}/cart`;

describe('CartStore', () => {
  const lamp = buildProduct({ id: 1, price: 20, stock: 5 });
  const chair = buildProduct({ id: 2, price: 80, discountPercentage: 20, stock: 2 });
  let http: HttpTestingController;
  let cart: CartStore;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: TranslocoService, useValue: { translate: (key: string) => key } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    cart = TestBed.inject(CartStore);
    TestBed.tick();
    answer({ lines: [], unavailable: [] });
  });

  function answer(saved: Cart): void {
    http.expectOne({ method: 'GET', url: CART_URL }).flush(saved);
  }

  it('adds up quantities, the total and the price before discounts', () => {
    cart.add(lamp, 2);
    cart.add(chair);
    expect(cart.count()).toBe(3);
    expect(cart.total()).toBe(120);
    expect(cart.subtotal()).toBe(140);
  });

  it('never holds more than the stock', () => {
    expect(cart.add(chair, 5)).toBe(2);
    expect(cart.add(chair)).toBe(0);
    cart.setQuantity(chair.id, 99);
    expect(cart.quantityOf(chair.id)).toBe(2);
  });

  it('removes a product when its quantity reaches zero', () => {
    cart.add(lamp);
    cart.setQuantity(lamp.id, 0);
    expect(cart.lines()).toEqual([]);
  });

  it('ignores an answer that a newer change has overtaken', () => {
    cart.add(lamp);
    cart.setQuantity(lamp.id, 3);
    const [first, second] = http.match({ method: 'PUT', url: `${CART_URL}/${lamp.id}` });
    first.flush({ lines: [{ product: lamp, quantity: 1 }], unavailable: [] });
    expect(cart.quantityOf(lamp.id)).toBe(3);
    second.flush({ lines: [{ product: lamp, quantity: 2 }], unavailable: [] });
    expect(cart.quantityOf(lamp.id)).toBe(2);
  });

  it('goes back to what the server has when a change is refused', () => {
    cart.add(lamp, 3);
    http
      .expectOne({ method: 'PUT', url: `${CART_URL}/${lamp.id}` })
      .flush({ error: 'server' }, { status: 500, statusText: 'Error' });
    answer({ lines: [{ product: lamp, quantity: 1 }], unavailable: [] });
    expect(cart.quantityOf(lamp.id)).toBe(1);
  });
});
