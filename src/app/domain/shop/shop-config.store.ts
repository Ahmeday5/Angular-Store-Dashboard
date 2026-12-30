import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of, tap } from 'rxjs';
import { ShopConfig } from '@contract/api';
import { API_URL } from '@core/config/api';
import { CurrencyStore } from '@core/i18n/currency.store';

/** Shipping prices and exchange rates. Null until they arrive, or if they do not. */
@Injectable({ providedIn: 'root' })
export class ShopConfigStore {
  private readonly currency = inject(CurrencyStore);

  readonly config = toSignal(
    inject(HttpClient)
      .get<ShopConfig>(`${API_URL}/config`)
      .pipe(
        tap(({ rates }) => this.currency.setRates(rates)),
        catchError(() => of(null)),
      ),
    { initialValue: null },
  );
}
