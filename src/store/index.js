import { configureStore } from '@reduxjs/toolkit';
import demoReducer from '../entities/demo/redux/demo.reducer';
import divisionReducer from '../entities/division/redux/division.reducer';
import kantorReducer from '../entities/division/redux/kantor.reducer';
import colorReducer from '../entities/color/redux/color.reducer';

export const store = configureStore({
    reducer: {
        // JANGAN HAPUS KOMEN INI (untuk generate entity)
        demo: demoReducer,
        division: divisionReducer,
        kantor: kantorReducer,
        color: colorReducer,
    },
    middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware({
            serializableCheck: false
        })
});

export default store;
