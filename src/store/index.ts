import { InjectionKey } from 'vue'
import { createStore, Store } from 'vuex'

export interface State {
    version: '1.0.0'
}

export const key: InjectionKey<Store<State>> = Symbol()

export const store = createStore<State>({
    state: {
        version: '1.0.0'
    }
})
