const express = require("express");
const mysql = require("mysql2");
const path = require("path");
const bcrypt = require("bcrypt");

const session = require("express-session");
const methodOverride = require("method-override");
require("dotenv").config();
const app = express();
const noteRoutes = require("./routes/noteRoutes");
const multer = require("multer");

app.use(
    "/uploads",
    express.static("public/uploads")
);
app.use(express.static("public"));

const storage = multer.diskStorage({

    destination: function(req,file,cb){

        cb(null,"public/uploads");

    },

    filename: function(req,file,cb){

        cb(
            null,
            Date.now() +
            path.extname(file.originalname)
        );

    }

});

const upload = multer({
    storage: storage
});

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "public")));
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(
session({
secret: process.env.SESSION_SECRET,
resave: false,
saveUninitialized: false,
})
);
const connection = mysql.createConnection({
host: process.env.DB_HOST,
user: process.env.DB_USER,
password: process.env.DB_PASSWORD,
database: process.env.DB_NAME,
});
connection.connect((err) => {
if (err) {
console.log(err);
} else {
console.log("MySQL Connected");
3
}
});
function isLoggedIn(req, res, next) {
if (!req.session.userId) {
return res.redirect("/login");
}
next();
}
app.get("/", (req, res) => {
res.render("home");
});
app.get("/register", (req, res) => {
res.render("register");
});
app.post("/register", async (req, res) => {
let { username, email, password } = req.body;
try {
const hashedPassword = await bcrypt.hash(password, 10);
let q = `INSERT INTO users(username,email,password) VALUES(?,?,?)`;
connection.query(
q,
[username, email, hashedPassword],
(err, result) => {
if (err) {
console.log(err);
return res.send("Registration Error");
}
res.redirect("/login");
}
);
} catch (err) {
console.log(err);
}
});
app.get("/login", (req, res) => {
res.render("login");
});
app.post("/login", (req, res) => {
4
let { email, password } = req.body;
let q = `SELECT * FROM users WHERE email=?`;
connection.query(q, [email], async (err, result) => {
if (err) {
console.log(err);
return res.send("Login Error");
}
if (result.length == 0) {
return res.send("User Not Found");
}
let user = result[0];
const validUser = await bcrypt.compare(password, user.password);
if (!validUser) {
return res.send("Wrong Password");
}
req.session.userId = user.id;
req.session.username = user.username;
res.redirect("/dashboard");
});
});
app.get("/dashboard",(req,res)=>{

    let totalQuery = `
    SELECT COUNT(*) AS total
    FROM tasks
    WHERE user_id=?
    `;

    let completedQuery = `
    SELECT COUNT(*) AS completed
    FROM tasks
    WHERE status='Completed'
    AND user_id=?
    `;

    let pendingQuery = `
    SELECT COUNT(*) AS pending
    FROM tasks
    WHERE status='Pending'
    AND user_id=?
    `;

    connection.query(
        totalQuery,
        [req.session.userId],
        (err,totalResult)=>{

            if(err){
                console.log(err);
            }

            connection.query(
                completedQuery,
                [req.session.userId],
                (err,completedResult)=>{

                    if(err){
                        console.log(err);
                    }

                    connection.query(
                        pendingQuery,
                        [req.session.userId],
                        (err,pendingResult)=>{

                            if(err){
                                console.log(err);
                            }

                            let total =
                            totalResult[0].total;

                            let completed =
                            completedResult[0].completed;

                            let pending =
                            pendingResult[0].pending;

                            let inProgress = total - completed - pending;

                            let productivity = 0;

                            if(total > 0){

                                productivity =
                                Math.round(
                                    (completed / total) * 100
                                );
                            }

                        res.render("dashboard",{
    username: req.session.username,
    total,
    completed,
    pending,
    inProgress,
    productivity
});   
                        }
                    );
                }
            );
        }
    );
});
app.get("/tasks",(req,res)=>{

    let search = req.query.search || "";

    let status = req.query.status || "";

    let q = `
    SELECT * FROM tasks
    WHERE user_id=?
    `;

    let values = [req.session.userId];

    /* SEARCH */

    if(search){

        q += `
        AND title LIKE ?
        `;

        values.push(`%${search}%`);
    }

    /* FILTER */

    if(status){

        q += `
        AND status=?
        `;

        values.push(status);
    }

    q += `
    ORDER BY due_date ASC
    `;

    connection.query(q,values,(err,tasks)=>{

        if(err){

            console.log(err);

            return res.send(
                "Database Error"
            );
        }

        res.render(
            "tasks",
            {
                tasks,
                search,
                status
            }
        );
    });
});
app.get("/tasks/new", isLoggedIn, (req, res) => {
res.render("addTask");
});

app.post("/tasks",(req,res)=>{

    let {
        title,
        description,
        priority,
        due_date
    } = req.body;

    let q = `
    INSERT INTO tasks
    (title,description,priority,status,due_date,user_id)
    VALUES(?,?,?,?,?,?)
    `;

    connection.query(
        q,
        [
            title,
            description,
            priority,
            "Pending",
            due_date,
            req.session.userId
        ],
        (err,result)=>{

            if(err){
                console.log(err);
                return res.send("Insert Error");
            }

            res.redirect("/tasks");
        }
    );
});

app.get("/tasks/:id/edit", isLoggedIn, (req, res) => {
6
let { id } = req.params;
let q = `SELECT * FROM tasks WHERE id=?`;
connection.query(q, [id], (err, result) => {
if (err) {
console.log(err);
return res.send("Edit Error");
}
let task = result[0];
res.render("editTask", { task });
});
});
app.patch("/tasks/:id", isLoggedIn, (req, res) => {
let { id } = req.params;
let { title, description, priority, status } = req.body;
let q = `UPDATE tasks
 SET title=?, description=?, priority=?, status=?
 WHERE id=?`;
connection.query(
q,
[title, description, priority, status, id],
(err, result) => {
if (err) {
console.log(err);
return res.send("Update Error");
}
res.redirect("/tasks");
}
);
});
app.delete("/tasks/:id", isLoggedIn, (req, res) => {
let { id } = req.params;
let q = `DELETE FROM tasks WHERE id=?`;
connection.query(q, [id], (err, result) => {
if (err) {
console.log(err);
return res.send("Delete Error");
7
}
res.redirect("/tasks");
});
});
app.get("/logout", (req, res) => {
req.session.destroy();
res.redirect("/login");
});
app.listen(8080, () => {
console.log("Server running on port 8080");
});

/* =========================
   SEARCH TASKS
========================= */

app.get("/tasks/search", (req,res)=>{

    let search = req.query.search;

    let q = `
    SELECT * FROM tasks
    WHERE title LIKE ?
    AND user_id=?
    `;

    connection.query(
        q,
        [
            `%${search}%`,
            req.session.userId
        ],
        (err,result)=>{

            if(err){
                console.log(err);
                return res.send("Search Error");
            }

            res.render("tasks",{
                tasks: result
            });
        }
    );
});
app.get("/notes",(req,res)=>{

    let q = `
    SELECT * FROM notes
    WHERE user_id=?
    `;

    connection.query(
        q,
        [req.session.userId],
        (err,result)=>{

            if(err){
                console.log(err);
                return res.send("Error");
            }

            res.render("notes",{
                notes: result
            });
        }
    );
});
app.post("/notes",(req,res)=>{

    let {
        title,
        content
    } = req.body;

    let q = `
    INSERT INTO notes(title,content,user_id)
    VALUES(?,?,?)
    `;

    connection.query(
        q,
        [
            title,
            content,
            req.session.userId
        ],
        (err,result)=>{

            if(err){
                console.log(err);
                return res.send("Insert Error");
            }

            res.redirect("/notes");
        }
    );
});

app.delete("/notes/:id",(req,res)=>{

    let { id } = req.params;

    let q = `
    DELETE FROM notes
    WHERE id=?
    `;

    connection.query(q,[id],(err,result)=>{

        if(err){
            console.log(err);
            return res.send("Delete Error");
        }

        res.redirect("/notes");
    });
});

app.get("/profile",(req,res)=>{

    let q = `
    SELECT * FROM users
    WHERE id=?
    `;

    connection.query(q,[req.session.userId],(err,result)=>{

        if(err){
            console.log(err);
            return res.send("Error");
        }

        res.render("profile",{
            user: result[0]
        });

    });

});

app.get("/edit-profile",(req,res)=>{

    let q = `
    SELECT * FROM users
    WHERE id=?
    `;

    connection.query(
        q,
        [req.session.userId],
        (err,result)=>{

            if(err){
                console.log(err);
                return res.send("Error");
            }

            res.render("editProfile",{
                user: result[0]
            });

        }
    );
});

app.post(
    "/edit-profile",
    upload.single("profile_pic"),
    (req,res)=>{

        let {
            full_name,
            bio
        } = req.body;

        let profile_pic = null;

        if(req.file){

            profile_pic =
            "/uploads/" + req.file.filename;

        }

        let q = `
        UPDATE users
        SET
        full_name=?,
        bio=?,
        profile_pic=?
        WHERE id=?
        `;

        connection.query(
            q,
            [
                full_name,
                bio,
                profile_pic,
                req.session.userId
            ],
            (err,result)=>{

                if(err){
                    console.log(err);
                    return res.send("Error");
                }

                res.redirect("/profile");

            }
        );

    }
);