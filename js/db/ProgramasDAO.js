import { db } from './ResidenciaDB.js';
import { CertameProgramasDAO } from './CertameProgramasDAO.js';
import { verificarCiclo } from '../utils/validators.js';

export const ProgramasDAO = {
    async criar(dados) {
        const tx = await db.transaction(['programas'], 'readwrite');
        const store = tx.objectStore('programas');
        const programa = {
            ...dados,
            acessoDireto: dados.acessoDireto !== false,
            createdAt: new Date(),
            updatedAt: new Date()
        };
        return new Promise((resolve, reject) => {
            const request = store.add(programa);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    async buscarPorId(id) {
        const tx = await db.transaction(['programas'], 'readonly');
        const store = tx.objectStore('programas');
        return new Promise((resolve, reject) => {
            const request = store.get(id);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    async listarTodos() {
        const tx = await db.transaction(['programas'], 'readonly');
        const store = tx.objectStore('programas');
        return new Promise((resolve, reject) => {
            const request = store.getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    async listarAcessoDireto() {
        const todos = await this.listarTodos();
        return todos.filter(p => p.acessoDireto);
    },

    async listarComPreRequisito() {
        const todos = await this.listarTodos();
        return todos.filter(p => !p.acessoDireto && p.preRequisitoId);
    },

    async buscarPorEspecialidade(especialidade) {
        const tx = await db.transaction(['programas'], 'readonly');
        const store = tx.objectStore('programas');
        const index = store.index('idx_especialidade');
        return new Promise((resolve, reject) => {
            const request = index.get(especialidade);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    async buscarDependentes(programaId) {
        const todos = await this.listarTodos();
        return todos.filter(p => p.preRequisitoId === programaId);
    },

    async buscarEmUsoEmCertames(programaId) {
        const certameProgramas = await CertameProgramasDAO.buscarPorPrograma(programaId);
        return certameProgramas.length > 0;
    },

    async verificarCiclo(programaId, candidatoPreReqId) {
        const todos = await this.listarTodos();
        return verificarCiclo(programaId, candidatoPreReqId, todos);
    },

    async atualizar(id, dados) {
        const tx = await db.transaction(['programas'], 'readwrite');
        const store = tx.objectStore('programas');
        return new Promise((resolve, reject) => {
            const getRequest = store.get(id);
            getRequest.onsuccess = async () => {
                const programa = getRequest.result;
                if (!programa) {
                    reject(new Error('Programa não encontrado'));
                    return;
                }
                const atualizado = {
                    ...programa,
                    ...dados,
                    updatedAt: new Date()
                };
                const putRequest = store.put(atualizado);
                putRequest.onsuccess = () => resolve(putRequest.result);
                putRequest.onerror = () => reject(putRequest.error);
            };
            getRequest.onerror = () => reject(getRequest.error);
        });
    },

    async deletar(id) {
        const tx = await db.transaction(['programas'], 'readwrite');
        const store = tx.objectStore('programas');
        return new Promise((resolve, reject) => {
            const request = store.delete(id);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }
};
