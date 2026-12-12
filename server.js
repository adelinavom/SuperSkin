//Adelina Vomisescu 

//the code written is adapted from week9 lecture notes on node.js servers and routing
//express has been briefly shown in week8 lecture notes and further found and adapted here from w3schools ; https://www.w3schools.com/nodejs/nodejs_express.asp 

//adapted code relating mongodb https://www.w3schools.com/nodejs/nodejs_environment.asp

require('dotenv').config();// importing the dotenv module to load environment variables from a .env file

const express = require('express');// importing the express module
const path = require('path');// importing the path module
const { MongoClient } = require('mongodb');// importing the mongodb module
const { request } = require('http');
//mongoclient allows the node.js app to talk with mongodb using the driver i installed

const app = express();// creating an instance of the express application

app.use(express.json());//enabling json request processing
app.use(express.static(path.join(__dirname, "css")));// allows express to serve my css stylesheet to the browser
app.use(express.static(path.join(__dirname, "images")));


//mongoDB connection
const uri = process.env.MONGODB_URI;// getting the mongodb uri from the environment variables
const client = new MongoClient(uri);//creates a mongodb client

let db;//declares variable to hold database ref

//connect to the database
async function connectDB() {//defines an asynchronous connection

    try {
        await client.connect();
        db = client.db("superskin");//selects my database
        console.log("Connected to MongoDB sucessfully");
        app.listen(3000, "localhost", () => {//starts the web server
            console.log("SuperSkin server is running on port 3000");
        });
    }catch (error){//handles potential connetcion errors
        console.log("MongoDB connection failed", error.message);
    }
    
}


//home page

app.get('/index', (request, response) => {// creating a route for the home
     response.sendFile(path.join(__dirname, 'views', 'index.html'));
});

//product inventory page

app.get('/inventory', (request, response) => {// creating a route for the product inventory
    response.sendFile(path.join(__dirname, 'views', 'inventory.html'));
});

//add product page  
app.get('/addProduct', (request, response) => {// creating a route for the add product
    response.sendFile(path.join(__dirname, 'views', 'addProduct.html'));
});

//analytics page
app.get('/analytics', (request, response) => {// creating a route for the analytics
    response.sendFile(path.join(__dirname, 'views', 'analytics.html'));
});

//retrieve all products
app.get("/api/products", async(request,response) => {//creates a route for retrieving products
    try{
        const products = await db.collection("products").find({}).toArray();//accesses our products collection
        response.json(products);//returns the product data in json format
    }catch (error){
        console.log(error);

        response.status(500).json({//returns error status if retrieval fails
            message: "Error retrieving products"
        });
    }

});

//add a new product
app.post("/api/products", async(request,response)=> {// receives a post request
    try{
        const product ={//constructs new product
            productID: request.body.productID,//accesses submitted info
            name: request.body.name,
            category: request.body.category,
            description: request.body.description,
            price: request.body.price,
            quantity: request.body.quantity
        };

        //validating product information
        if(
            typeof product.productID !== "string" ||// typeof checks the data type
            product.productID.trim() === "" ||// .trim helps detect empty text fields
            typeof product.name !== "string" ||
            product.name.trim() === "" ||
            !["Face Care", "Makeup", "Beauty Care"].includes(product.category) ||
            typeof product.description !== "string" ||
            product.description.trim() === "" ||
            !Number.isFinite(product.price) ||//checks that the price is finite number
            product.price <0 ||
            !Number.isInteger(product.quantity) ||//ensures that the numbe ris an integer
            product.quantity <0
        ){
            return response.status(400).json({
                message: "Invalid product information"
            });
        }

        //check for an existing product ID
        const existingProduct = await db.collection("products").findOne({ //checks whether the product ID already exists
            productID: productID});

        if (existingProduct){
            return response.status(409).json({// code 409 - duplicate product id
                message: "Product ID already exists"
            });

        }

        //insert product into MongoDB
        await db.collection("products").insertOne(product);// inserts the new product into mongodb
        response.status(201).json({// code 201- product sucessfully created
            message: "Product added successfully"
        });
    }catch (error){// try and catch handle errors
        console.log(error);
        response.status(500),json({// code 500 - server or database operation failed
            message: "Error adding product"
        });
    }
});

//updating an existing a product

app.put("/api/products/:productID", async (request, response) => {

    try{

        const productID = request.params.productID;

        const product ={//constructs new product
            name: request.body.name,
            category: request.body.category,
            description: request.body.description,
            price: request.body.price,
            quantity: request.body.quantity
        };

        //validating the updated product information
        if(
            typeof product.name !== "string" ||
            product.name.trim() === "" ||
            !["Face Care", "Makeup", "Beauty Care"].includes(product.category) ||
            typeof product.description !== "string" ||
            product.description.trim() === "" ||
            !Number.isFinite(product.price) ||//checks that the price is finite number
            product.price <0 ||
            !Number.isInteger(product.quantity) ||//ensures that the numbe ris an integer
            product.quantity <0
        ){
            return response.status(400).json({
                message: "Invalid product information"
            });
        }

        //check for an existing product ID
        const existingProduct = await db.collection("products").findOne({ //checks whether the product ID already exists
            productID: productID});

            console.log(existingProduct);

        if (!existingProduct){
            return response.status(404).json({
                message: "Product not found"
            });

        }

        //update the product in  mongodb
        await db.collection("products").updateOne({
            productID: productID},{$set: product}
        );

        response.status(200).json({
            message: "Product updated sucessfully"
        });
    }catch (error){
        console.log(error);
        response.status(500).json({
            message: "Error updating product"
        });
    }


});

//deleting a product
app.delete("/api/products/:productID", async(request, response)=> {
    try{
        const productID = request.params.productID;
        const result = await db.collection("products").deleteOne({
            productID: productID
        });

        if (result.deletedCount === 0){
            return response.status(404).json({
                message: "Product not found"
            });
        }

        response.status(200).json({
            message: "Product deleted successfully"
        });
    }catch (error){
        console.log(error);
        response.status(500).json({
            message: "Error deleting product"
        });
    }
});

//404 page
app.use((request, response) => {// creating a route for the 404 page
    response.status(404).sendFile(path.join(__dirname, 'views', '404.html'));
}); 

//establishing database connection
connectDB();





// using the http routing approch 

//const http = require('http');// importing the http module
//const fs = require('fs');// importing the file system module

/*const server = http.createServer((request, response) => {// creating a server

    console.log(request.url, request.method);// displaying the request url and method in the terminal
    
    response.setHeader('Content-Type', 'text/html');// setting the response header
    
    //creating the routes

    let path = "./views/";// setting the path to the views folder
    switch(request.url){// using a switch statement to handle the routes
        
        case '/index':
            path += 'index.html';// setting the path to the index.html file
            response.statusCode = 200;// setting the response status code to 200
            break;

        case '/inventory':
            path += 'inventory.html';// setting the path to the inventory.html file
            response.statusCode = 200;// setting the response status code to 200
            break;

        case '/addProduct':
            path += 'addProduct.html';// setting the path to the addProduct.html file
            response.statusCode = 200;
            break;

        case '/analytics':
            path += 'analytics.html';
            response.statusCode = 200;
            break;
        
        default:
            path += '404.html';// setting the path to the 404.html file
            response.statusCode = 404;
            break;

    }

    fs.readFile(path, (error, data) => {// reading the file at the specified path
        if (error) {// if there is an error reading the file
            console.log(error);// log the error to the terminal
            response.end();
        } else {
            response.end(data);
        }

    });

});
server.listen(3000, "localhost", () => {// local host refers to my computer, 3000 is the port number
    console.log('Server started. Listening for incoming requests....');
});*/