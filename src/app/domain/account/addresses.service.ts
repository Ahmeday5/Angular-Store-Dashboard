import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Address } from '@contract/api';
import { API_URL } from '@core/config/api';

export type { Address };
export type AddressDraft = Omit<Address, 'id'>;

const ADDRESSES_URL = `${API_URL}/addresses`;

/** The visitor's address book. */
@Injectable({ providedIn: 'root' })
export class AddressesService {
  private readonly http = inject(HttpClient);

  list(): Observable<Address[]> {
    return this.http.get<Address[]>(ADDRESSES_URL);
  }

  /** Without an id, a new address is added. */
  save(address: AddressDraft, id?: string): Observable<Address> {
    return id
      ? this.http.put<Address>(`${ADDRESSES_URL}/${id}`, address)
      : this.http.post<Address>(ADDRESSES_URL, address);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${ADDRESSES_URL}/${id}`);
  }
}
