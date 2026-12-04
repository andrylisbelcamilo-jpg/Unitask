
import { auth, googleProvider, db } from "./firebase.js";

import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signInWithPopup,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

import {
    collection,
    addDoc,
    getDocs,
    doc,
    updateDoc,
    deleteDoc
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

// 1. Buscar los elementos de la página.
const openFormBtn = document.getElementById("openFormBtn");
const closeFormBtn = document.getElementById("closeFormBtn");
const taskFormSection = document.getElementById("taskFormSection");
const taskForm = document.getElementById("taskForm");
const formMessage = document.getElementById("formMessage");
const taskList = document.getElementById("taskList");
const emptyState = document.getElementById("emptyState");
const searchTask = document.getElementById("searchTask");

const loginForm = document.getElementById("loginForm");
const registerBtn = document.getElementById("registerBtn");
const googleLoginBtn = document.getElementById("googleLoginBtn");
const authMessage = document.getElementById("authMessage");
const authSection = document.getElementById("authSection");
const appSection = document.getElementById("appSection");
const studentEmail = document.getElementById("studentEmail");
const welcomeTitle = document.getElementById("welcomeTitle");
const taskStatusMessage = document.getElementById("taskStatusMessage");


function updateWelcome() {
    const hour = new Date().getHours();

    if (hour < 12) {
        welcomeTitle.textContent = "¡Buenos días! Vamos a organizar tu día.";
    } else if (hour < 19) {
        welcomeTitle.textContent = "¡Buenas tardes! Vamos a organizar tu día.";
    } else {
        welcomeTitle.textContent = "¡Buenas noches! Vamos a organizar tu día.";
    }
}

const logoutBtn = document.getElementById("logoutBtn");

// 2. Variables de la aplicación.
let tasks = [];
let currentUser = null;

// Obtener la colección de tareas del estudiante conectado.
function getTasksCollection() {
    return collection(db, "users", currentUser.uid, "tasks");
}

// 3. Cargar las tareas desde Firestore.
async function loadTasks(user) {
    try {
        const tasksCollection = collection(
            db,
            "users",
            user.uid,
            "tasks"
        );

        const snapshot = await getDocs(tasksCollection);

        tasks = snapshot.docs.map(function (document) {
            return {
                id: document.id,
                ...document.data()
            };
        });

        renderTasks();
    } catch (error) {
        console.error("Error al cargar las tareas:", error);
        alert("No se pudieron cargar las tareas. Inténtalo de nuevo.");
    }
}

// 4. Abrir el formulario para crear tareas.
openFormBtn.addEventListener("click", function () {
    taskFormSection.classList.remove("hidden");
    formMessage.textContent = "";
    document.getElementById("taskTitle").focus();
});

// 5. Cerrar el formulario.
closeFormBtn.addEventListener("click", function () {
    taskFormSection.classList.add("hidden");
});

// 6. Crear y guardar una tarea en Firestore.
taskForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    if (!currentUser) {
        formMessage.textContent = "Inicia sesión para guardar tareas.";
        return;
    }

    const title = document.getElementById("taskTitle").value.trim();
    const subject = document.getElementById("taskSubject").value.trim();
    const date = document.getElementById("taskDate").value;
    const priority = document.getElementById("taskPriority").value;

    if (!title || !subject || !date) {
        formMessage.textContent =
            "Completa todos los campos obligatorios.";
        return;
    }

    const saveTaskBtn = taskForm.querySelector('button[type="submit"]');
    saveTaskBtn.disabled = true;
    saveTaskBtn.textContent = "Guardando...";

    try {
        await addDoc(getTasksCollection(), {
            title: title,
            subject: subject,
            date: date,
            priority: priority,
            completed: false
        });
    
        taskStatusMessage.textContent = "¡Tarea guardada correctamente!";

        taskForm.reset();
        taskFormSection.classList.add("hidden");
        formMessage.textContent = "";

        saveTaskBtn.disabled = false;
        saveTaskBtn.textContent = "Guardar tarea";

        await loadTasks(currentUser);
    } catch (error) {
        console.error("Error al guardar la tarea:", error);
        formMessage.textContent =
            "No se pudo guardar la tarea. Inténtalo de nuevo.";
    }

    saveTaskBtn.disabled = false;
    saveTaskBtn.textContent = "Guardar tarea";
});

// 7. Mostrar las tareas en la página.
function renderTasks() {
    taskList.replaceChildren();

    const searchText = searchTask.value.trim().toLowerCase();

    const filteredTasks = tasks.filter(function (task) {
        return (
            task.title.toLowerCase().includes(searchText) ||
            task.subject.toLowerCase().includes(searchText)
        );
    });

    // Actualizar las estadísticas.
    const statNumbers = document.querySelectorAll(".stat-card strong");

    const completedCount = tasks.filter(function (task) {
        return task.completed;
    }).length;

    if (statNumbers.length >= 3) {
        statNumbers[0].textContent = tasks.length;
        statNumbers[1].textContent = tasks.length - completedCount;
        statNumbers[2].textContent = completedCount;
    }

    // Mostrar mensajes cuando no hay tareas o resultados.
    emptyState.classList.toggle("hidden", filteredTasks.length > 0);

    const emptyTitle = emptyState.querySelector("h3");
    const emptyMessage = emptyState.querySelector("p");

    if (tasks.length === 0) {
        emptyTitle.textContent = "Tu espacio está listo";
        emptyMessage.textContent =
            "Agrega tu primera tarea para comenzar a organizarte.";
    } else if (filteredTasks.length === 0) {
        emptyTitle.textContent = "No encontramos tareas";
        emptyMessage.textContent =
            "Prueba con otro nombre o materia.";
    }

    // Crear una tarjeta por cada tarea.
    filteredTasks.forEach(function (task) {
        const card = document.createElement("article");
        card.className = "task-card";

        if (task.completed) {
            card.classList.add("completed");
        }

        const title = document.createElement("h3");
        title.className = "task-title";
        title.textContent = task.title;

        const details = document.createElement("div");
        details.className = "task-details";

        const subject = document.createElement("span");
        subject.textContent = "Materia: " + task.subject;

        const date = document.createElement("span");
        date.textContent = "Entrega: " + task.date;

        details.append(subject, date);

        const priority = document.createElement("span");
        priority.className = "priority-badge";

        if (task.priority === "Alta") {
            priority.classList.add("high");
        } else if (task.priority === "Baja") {
            priority.classList.add("low");
        }

        priority.textContent = "Prioridad: " + task.priority;

        const actions = document.createElement("div");
        actions.className = "task-actions";

        // Botón para completar o volver a dejar pendiente.
        const completeBtn = document.createElement("button");
        completeBtn.type = "button";
        completeBtn.textContent = task.completed
            ? "Marcar pendiente"
            : "Completar";

        completeBtn.addEventListener("click", async function () {
            if (!currentUser) return;

            completeBtn.disabled = true;

            try {
                const taskDocument = doc(
                    db,
                    "users",
                    currentUser.uid,
                    "tasks",
                    task.id
                );

                await updateDoc(taskDocument, {
                    completed: !task.completed
                });

                task.completed = !task.completed;

                taskStatusMessage.textContent = task.completed
                ? "¡Tarea completada correctamente!"
                : "La tarea volvió a estar pendiente.";

                renderTasks();
            } catch (error) {
                console.error("Error al actualizar la tarea:", error);
                alert("No se pudo actualizar la tarea.");
                completeBtn.disabled = false;
            }
        });

        // Botón para eliminar una tarea.
        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.className = "delete-btn";
        deleteBtn.textContent = "Eliminar";

        deleteBtn.addEventListener("click", async function () {
            if (!currentUser) return;

            const confirmed = confirm(
                "¿Seguro que quieres eliminar esta tarea?"
            );

            if (!confirmed) return;

            deleteBtn.disabled = true;

            try {
                const taskDocument = doc(
                    db,
                    "users",
                    currentUser.uid,
                    "tasks",
                    task.id
                );

                
                await deleteDoc(taskDocument);

                tasks = tasks.filter(function (item) {
                return item.id !== task.id;
                });

                taskStatusMessage.textContent =
                    "La tarea se eliminó correctamente.";

                renderTasks();

            } catch (error) {
                console.error("Error al eliminar la tarea:", error);
                alert("No se pudo eliminar la tarea.");
                deleteBtn.disabled = false;
            }
        });

        actions.append(completeBtn, deleteBtn);
        card.append(title, details, priority, actions);
        taskList.append(card);
    });
}

// 8. Actualizar la lista al escribir en el buscador.
searchTask.addEventListener("input", renderTasks);

// 9. Iniciar sesión con correo y contraseña.
loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    try {
        await signInWithEmailAndPassword(auth, email, password);
        authMessage.textContent = "";
    } catch (error) {
        console.error("Error al iniciar sesión:", error);
        authMessage.textContent =
            "No se pudo iniciar sesión. Revisa tus datos.";
    }
});

// 10. Crear una cuenta.
registerBtn.addEventListener("click", async function () {
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    if (!email || password.length < 6) {
        authMessage.textContent =
            "Escribe un correo válido y una contraseña de al menos 6 caracteres.";
        return;
    }

    try {
        await createUserWithEmailAndPassword(auth, email, password);
        authMessage.textContent = "";
    } catch (error) {
        console.error("Error al crear la cuenta:", error);
        authMessage.textContent =
            "No se pudo crear la cuenta. Comprueba los datos.";
    }
});


 // 11. Iniciar sesión con Google.
googleLoginBtn.addEventListener("click", async function () {
    try {
        authMessage.textContent = "Conectando con Google...";

        await signInWithPopup(auth, googleProvider);

        authMessage.textContent = "";
    } catch (error) {
        console.error("Error al iniciar sesión con Google:", error);

        authMessage.textContent =
            "Error: " + error.code + " - " + error.message;
    }
});


// 12. Cerrar sesión.
logoutBtn.addEventListener("click", async function () {
    try {
        await signOut(auth);
    } catch (error) {
        console.error("No se pudo cerrar la sesión:", error);
        alert("No se pudo cerrar la sesión. Inténtalo de nuevo.");
    }
});

// 13. Mostrar la pantalla adecuada y cargar las tareas del usuario.
onAuthStateChanged(auth, async function (user) {
    currentUser = user;

    if (user) {
        authSection.classList.add("hidden");
        appSection.classList.remove("hidden");

        studentEmail.textContent = user.email || "Estudiante";
        updateWelcome();

        await loadTasks(user);
    } else {
        appSection.classList.add("hidden");
        authSection.classList.remove("hidden");


        studentEmail.textContent = "";
        tasks = [];
        renderTasks();
    }
});


// 14. Registrar el Service Worker.
if ("serviceWorker" in navigator) {
    window.addEventListener("load", async function () {
        try {
            await navigator.serviceWorker.register(
                "./service-worker.js"
            );

            console.log("UniTask: Service Worker registrado.");
        } catch (error) {
            console.error(
                "Error al registrar el Service Worker:",
                error
            );
        }
    });
}

