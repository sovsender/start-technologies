import { KeyValuePipe } from '@angular/common'
import { Component, computed, inject } from '@angular/core'
import { toSignal } from '@angular/core/rxjs-interop'
import { RouterLink } from '@angular/router'
import { i18nPipe } from '@start9labs/shared'
import { T } from '@start9labs/start-core'
import { TuiButton } from '@taiga-ui/core'
import { PatchDB } from 'patch-db-client'

import { TableComponent } from 'src/app/routes/portal/components/table.component'
import { FormDialogService } from 'src/app/services/form-dialog.service'
import { DataModel } from 'src/app/services/patch-db/data-model'
import { TitleDirective } from 'src/app/services/title.service'
import { getCurrentManifest } from 'src/app/utils/get-package-data'
import { DeviceManage } from './manage'

@Component({
  template: `
    <ng-container *title>
      <div>
        <a tuiIconButton routerLink=".." iconStart="@tui.arrow-left">
          {{ 'Back' | i18n }}
        </a>
        {{ 'Devices' | i18n }}
      </div>
    </ng-container>
    <section class="g-card">
      <header>{{ 'Devices' | i18n }}</header>
      <table [appTable]="['Name', 'Type', 'Status', 'Services', null]">
        @for (entry of devices() | keyvalue; track entry.key) {
          @let device = entry.value;
          <tr>
            <td>{{ device.name }}</td>
            <td>{{ kinds[device.kind] | i18n }}</td>
            <td [class.g-positive]="device.connected">
              {{ (device.connected ? 'Connected' : 'Not connected') | i18n }}
            </td>
            <td [attr.data-label]="'Services' | i18n">
              {{ granted(device) || '—' }}
            </td>
            <td>
              <button
                tuiIconButton
                size="s"
                appearance="flat-grayscale"
                iconStart="@tui.settings"
                (click)="manage(entry.key)"
              >
                {{ 'Manage' | i18n }}
              </button>
            </td>
          </tr>
        } @empty {
          <tr>
            <td colspan="5">{{ 'No devices detected' | i18n }}</td>
          </tr>
        }
      </table>
    </section>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    td:last-child:not([colspan]) {
      text-align: end;
    }

    :host-context(tui-root._mobile) {
      tr {
        grid-template-columns: 1fr auto;
        row-gap: 0.25rem;
      }

      td {
        grid-column: 1;
      }

      td[data-label]::before {
        content: attr(data-label) ': ';
      }

      td:last-child:not([colspan]) {
        grid-column: 2;
        grid-row: 1 / span 4;
        align-self: center;
      }
    }
  `,
  imports: [
    RouterLink,
    i18nPipe,
    KeyValuePipe,
    TuiButton,
    TableComponent,
    TitleDirective,
  ],
})
export default class Devices {
  private readonly patch = inject<PatchDB<DataModel>>(PatchDB)
  private readonly formDialog = inject(FormDialogService)

  protected readonly devices = toSignal(this.patch.watch$('devices'), {
    initialValue: {} as DataModel['devices'],
  })
  private readonly packages = toSignal(this.patch.watch$('packageData'))
  private readonly titles = computed(
    () =>
      new Map(
        Object.values(this.packages() || {})
          .map(getCurrentManifest)
          .map(({ id, title }) => [id, title]),
      ),
  )
  protected readonly kinds = { optical: 'Optical drive' } as const

  protected granted(device: T.Device) {
    return device.grants.map(id => this.titles().get(id) ?? id).join(', ')
  }

  protected manage(id: string) {
    this.formDialog
      .open(DeviceManage, { label: 'Device', data: { id } })
      .subscribe()
  }
}
